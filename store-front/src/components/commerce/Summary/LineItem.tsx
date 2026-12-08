import { Link } from '@tanstack/react-router';
import { Price, QuantityStepper } from '@/components/ui';
import { cx, timesMoney } from '@/lib';
import type { ICartLine, IOrderLine } from '@/types';

const NOTICES = {
  sold_out: 'Sold out — remove it to check out',
  price_changed: 'The price has changed since you added this',
  low_stock: 'Only a few left',
} as const;

const LineImage = ({ line, children }: { line: ICartLine | IOrderLine; children?: React.ReactNode }) => (
  <div className="line-item-media media ratio-4x5">
    {children}
    {line.image && (
      <img src={line.image.url} alt="" width={line.image.width} height={line.image.height} loading="lazy" />
    )}
  </div>
);

export interface ILineItemProps {
  line: ICartLine | IOrderLine;
  /** `mini`: read-only, with the quantity as a badge — checkout and confirmation. */
  variant?: 'editable' | 'mini';
  onQuantityChange?: (quantity: number) => void;
  onRemove?: () => void;
  /** Disables the controls while a change is on its way to the server. */
  busy?: boolean;
  className?: string;
}

/** The mockup's `.line-item`: one line of the bag, in the drawer or an order summary. */
export const LineItem = ({
  line,
  variant = 'editable',
  onQuantityChange,
  onRemove,
  busy,
  className,
}: ILineItemProps) => {
  const meta = `${line.colorName} · ${line.size}`;
  const link = {
    to: '/products/$slug',
    params: { slug: line.productSlug },
  } as const;

  if (variant === 'mini') {
    return (
      <div className={cx('line-item', 'mini', className)}>
        <LineImage line={line}>
          <span className="line-item-qty-badge num" aria-hidden="true">
            {line.quantity}
          </span>
        </LineImage>
        <div className="line-item-body">
          <div className="line-item-top">
            <span className="line-item-name">
              {line.name}
              <span className="visually-hidden">, quantity {line.quantity}</span>
            </span>
            <Price value={line.lineTotal} />
          </div>
          <p className="line-item-meta">{meta}</p>
        </div>
      </div>
    );
  }

  const notice = 'notice' in line ? line.notice : null;
  const max = 'maxQuantity' in line ? line.maxQuantity : 10;

  return (
    <div className={cx('line-item', className)}>
      <Link className="line-item-media media ratio-4x5" {...link} tabIndex={-1} aria-hidden="true">
        {line.image && (
          <img src={line.image.url} alt="" width={line.image.width} height={line.image.height} loading="lazy" />
        )}
      </Link>
      <div className="line-item-body">
        <div className="line-item-top">
          <Link className="line-item-name" {...link}>
            {line.name}
          </Link>
          <Price
            value={line.lineTotal}
            compareAt={line.compareAtPrice && timesMoney(line.compareAtPrice, line.quantity)}
          />
        </div>
        <p className="line-item-meta">{meta}</p>
        {notice && <p className={cx('line-item-notice', notice === 'sold_out' && 'danger')}>{NOTICES[notice]}</p>}
        <div className="line-item-bottom">
          {onQuantityChange ? (
            <QuantityStepper
              size="sm"
              value={line.quantity}
              max={Math.max(max, line.quantity)}
              onChange={onQuantityChange}
              disabled={busy || notice === 'sold_out'}
              label={`Quantity of ${line.name}`}
            />
          ) : (
            <span className="small muted">Qty {line.quantity}</span>
          )}
          {onRemove && (
            <button type="button" className="line-item-remove" onClick={onRemove} disabled={busy}>
              Remove<span className="visually-hidden"> {line.name}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
