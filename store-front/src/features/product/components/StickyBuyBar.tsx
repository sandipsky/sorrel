import { Button, Select } from '@/components/ui';
import { cx, formatMoney } from '@/lib';
import type { IProduct } from '@/types';
import { resized } from '../product.utils';
import type { IBuySelection } from './BuyBox';
import './StickyBuyBar.scss';

export interface IStickyBuyBarProps {
  product: IProduct;
  selection: IBuySelection;
  /** Shown once the buy box's add-to-bag row has scrolled out of view. */
  visible: boolean;
  onSizeChange: (size: string) => void;
  onAdd: () => void;
  adding: boolean;
}

/** The mockup's `.buybar`: add to bag without scrolling back up. Hidden from everyone while off screen. */
export const StickyBuyBar = ({ product, selection, visible, onSizeChange, onAdd, adding }: IStickyBuyBarProps) => {
  const { color, size, variant } = selection;
  const sizes = product.options.sizes;
  const stockOf = (s: string) =>
    product.variants.find((v) => v.colorId === color?.id && v.size === s)?.stock ?? 0;
  const image = product.images[0] ?? product.image;

  return (
    <div className={cx('buybar', visible && 'is-visible')} aria-hidden={!visible} inert={!visible}>
      <div className="container buybar-inner">
        <div className="buybar-product">
          <span className="media ratio-4x5">{image && <img src={resized(image.url, 96, 120)} alt="" />}</span>
          <div>
            <p className="buybar-name">{product.name}</p>
            <p className="small muted">
              {[color?.name, size].filter(Boolean).join(' · ')} · {formatMoney(variant?.price ?? product.price)}
            </p>
          </div>
        </div>
        <div className="buybar-actions">
          {sizes.length > 1 && (
            <Select
              className="buybar-size"
              aria-label="Size"
              value={size ?? ''}
              onChange={(e) => e.target.value && onSizeChange(e.target.value)}
            >
              <option value="">Select size</option>
              {sizes.map((s) => (
                <option key={s} value={s} disabled={stockOf(s) <= 0}>
                  {s}
                  {stockOf(s) <= 0 ? ' — sold out' : ''}
                </option>
              ))}
            </Select>
          )}
          <Button onClick={onAdd} loading={adding} disabled={!!variant && variant.stock <= 0}>
            Add to bag
          </Button>
        </div>
      </div>
    </div>
  );
};
