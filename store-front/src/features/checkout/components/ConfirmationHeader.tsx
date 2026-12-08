import { Button, Icon } from '@/components/ui';
import { cx, formatDate } from '@/lib';
import type { IOrder } from '@/types';

/** The mockup's `.confirm-hero`: the tick, "Thank you, Maya.", and what happens next. */
export const ConfirmationHeader = ({ order, isOwner }: { order: IOrder; isOwner: boolean }) => {
  const pending = order.status === 'pending_payment';
  return (
    <section className="confirm-hero" aria-labelledby="confirm-title">
      <div className="confirm-hero-copy">
        <div className={cx('confirm-check', pending && 'pending')} aria-hidden="true">
          <Icon name={pending ? 'clock' : 'check'} />
        </div>
        <p className="label muted">
          Order <span className="num">{order.number}</span> &nbsp;·&nbsp; {pending ? 'Placed' : 'Confirmed'}{' '}
          {formatDate(order.placedAt, { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
        <h1 className="display-l" id="confirm-title">
          Thank you, <em>{order.shippingAddress.firstName}</em>.
        </h1>
        <p className="lead">
          {pending ? (
            <>
              Your order is in, and we’re confirming the payment. We’ll email <strong>{order.email}</strong> the moment
              it’s through.
            </>
          ) : (
            <>
              Your order is in. We’ve sent the receipt to <strong>{order.email}</strong> and we’ll email tracking the
              moment it leaves the studio.
            </>
          )}
        </p>
      </div>
      <div className="confirm-hero-actions">
        {isOwner ? (
          <>
            <Button size="lg" href={`/account/orders/${order.number}`}>
              Track this order
            </Button>
            <Button size="lg" variant="secondary" href="/shop">
              Continue shopping
            </Button>
          </>
        ) : (
          <Button size="lg" href="/shop">
            Continue shopping
          </Button>
        )}
        <button type="button" className="link small" onClick={() => window.print()}>
          <Icon name="download" size="sm" /> Print or save receipt
        </button>
      </div>
    </section>
  );
};
