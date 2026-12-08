import { Badge } from '@/components/ui';
import { cx, formatDiscount, formatMoney, plural } from '@/lib';
import type { ITotals } from '@/types';

export interface ITotalsProps {
  totals: ITotals;
  promoCode?: string | null;
  /** The chosen delivery method's name, shown beside "Shipping". */
  shippingLabel?: string;
  /** On a placed order: "Tax", not "Estimated tax". */
  final?: boolean;
  className?: string;
}

/**
 * The mockup's `.summary`: subtotal, discount, shipping, tax and total. Every figure comes from
 * the server (CART-07); this only lays them out.
 */
export const Totals = ({ totals, promoCode, shippingLabel, final, className }: ITotalsProps) => {
  const shipping =
    totals.itemCount === 0
      ? '—'
      : totals.shipping
        ? formatMoney(totals.shipping, { free: 'Free' })
        : totals.freeShippingRemaining.amount === 0
          ? 'Free'
          : 'At checkout';

  return (
    <dl className={cx('summary', className)}>
      <div className="summary-row">
        <dt>
          Subtotal <span className="subtle">· {plural(totals.itemCount, 'item')}</span>
        </dt>
        <dd>{formatMoney(totals.subtotal)}</dd>
      </div>
      {totals.discount.amount > 0 && (
        <div className="summary-row discount">
          <dt>Discount {promoCode && <Badge tone="muted">{promoCode}</Badge>}</dt>
          <dd>{formatDiscount(totals.discount)}</dd>
        </div>
      )}
      <div className="summary-row">
        <dt>Shipping {shippingLabel && <span className="subtle">· {shippingLabel}</span>}</dt>
        <dd>{shipping}</dd>
      </div>
      <div className="summary-row">
        <dt>{final || !totals.taxIsEstimate ? 'Tax' : 'Estimated tax'}</dt>
        <dd>{formatMoney(totals.tax)}</dd>
      </div>
      {totals.fees.map((fee) => (
        <div className="summary-row" key={fee.label}>
          <dt>{fee.label}</dt>
          <dd>{formatMoney(fee.amount)}</dd>
        </div>
      ))}
      <div className="summary-row total">
        <dt>Total</dt>
        <dd>
          <span className="summary-cur">{totals.total.currency}</span> {formatMoney(totals.total)}
        </dd>
      </div>
    </dl>
  );
};
