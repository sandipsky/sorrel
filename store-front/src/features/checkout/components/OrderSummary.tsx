import { LineItem, PromoCode, Totals } from '@/components/commerce';
import { Icon } from '@/components/ui';
import { cx } from '@/lib';
import type { ICart } from '@/types';

export const ORDER_SUMMARY_ID = 'co-summary';

/** The right-hand column: the bag's lines, a discount code and the totals. A toggled panel below 1025px. */
export const OrderSummary = ({ cart, open }: { cart: ICart; open: boolean }) => (
  <aside className={cx('checkout-aside', open && 'is-open')} id={ORDER_SUMMARY_ID} aria-label="Order summary">
    <div className="checkout-inner">
      <h2 className="h3 hide-tablet">Order summary</h2>
      <div className="co-items">
        {cart.lines.map((line) => (
          <LineItem key={line.id} line={line} variant="mini" />
        ))}
      </div>
      <div className="co-promo">
        <PromoCode />
      </div>
      <Totals totals={cart.totals} promoCode={cart.promoCode} shippingLabel={cart.shippingMethod?.name} />
      <ul className="co-assure">
        <li>
          <Icon name="returns" size="sm" /> Free returns within 30 days
        </li>
        <li>
          <Icon name="scissors" size="sm" /> Free repairs, for life
        </li>
        <li>
          <Icon name="shield" size="sm" /> Secure, encrypted payment
        </li>
      </ul>
    </div>
  </aside>
);
