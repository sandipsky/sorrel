import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { LineItem } from '@/components/commerce';
import { Button, OrderTracker, Status } from '@/components/ui';
import { useAddToCart } from '@/features/cart';
import { formatDate, formatMoney, plural } from '@/lib';
import type { IOrder } from '@/types';
import { inProgress, orderStatus, paymentLabel, returnRequested, trackerSteps } from '../account.format';

/** Up to three line images and a one-line summary. */
export const OrderThumbs = ({ order }: { order: IOrder }) => {
  const [first] = order.lines;
  const summary =
    order.lines.length === 1 && first
      ? `${first.name} · ${first.colorName}, ${first.size}`
      : `${plural(order.totals.itemCount, 'item')} · ${formatMoney(order.totals.total)}`;
  return (
    <div className="order-thumbs">
      {order.lines.slice(0, 3).map((line) => (
        <span key={line.id} className="media ratio-4x5">
          {line.image && <img src={line.image.url} alt={line.name} loading="lazy" />}
        </span>
      ))}
      <span className="small muted">{summary}</span>
    </div>
  );
};

/** Puts every line of a past order back in the bag, in the same size and colour. */
export const BuyAgain = ({ order }: { order: IOrder }) => {
  const addToCart = useAddToCart();
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    setBusy(true);
    try {
      for (const line of order.lines) await addToCart.mutateAsync({ variantId: line.variantId, quantity: line.quantity });
    } catch {
      // useAddToCart has already said what went wrong (sold out, not enough stock …)
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button size="sm" onClick={onClick} loading={busy}>
      Buy again
    </Button>
  );
};

export const TrackParcel = ({ order, variant }: { order: IOrder; variant?: 'primary' | 'secondary' }) =>
  order.tracking ? (
    <Button size="sm" variant={variant} href={order.tracking.url} target="_blank" rel="noreferrer" iconEnd="arrow-up-right">
      Track parcel
    </Button>
  ) : null;

export interface IOrderCardProps {
  order: IOrder;
  /** Show the tracker and every line: for an order still on its way. Collapsed orders show thumbnails. */
  expanded?: boolean;
}

/** The mockup's `.order`: number, date, total and status, then either the tracker and lines or a summary. */
export const OrderCard = ({ order, expanded = inProgress(order) }: IOrderCardProps) => {
  const status = orderStatus(order);
  const titleId = `order-${order.number}`;
  const details = { to: '/account/orders/$orderNumber', params: { orderNumber: order.number } } as const;

  return (
    <article className="order panel flush" aria-labelledby={titleId}>
      <header className="order-head">
        <div>
          <p className="label muted">Order</p>
          <p className="num" id={titleId}>
            {order.number}
          </p>
        </div>
        <div>
          <p className="label muted">Placed</p>
          <p>{formatDate(order.placedAt)}</p>
        </div>
        <div>
          <p className="label muted">Total</p>
          <p className="num">{formatMoney(order.totals.total)}</p>
        </div>
        <Status tone={status.tone}>{status.label}</Status>
      </header>

      {expanded && (
        <div className="order-body">
          <OrderTracker steps={trackerSteps(order)} />
          <div className="order-items">
            {order.lines.map((line) => (
              <LineItem key={line.id} line={line} variant="mini" />
            ))}
          </div>
        </div>
      )}

      <footer className="order-actions">
        {expanded ? (
          <span className="small muted">
            {order.shippingMethod.name} shipping · {paymentLabel(order.payment)}
          </span>
        ) : (
          <OrderThumbs order={order} />
        )}
        <div className="row wrap">
          <Link className="link small" {...details}>
            View details<span className="visually-hidden"> of order {order.number}</span>
          </Link>
          {order.canReturn && !returnRequested(order) && (
            <Button variant="secondary" size="sm" href={`/account/orders/${order.number}`}>
              Start a return
            </Button>
          )}
          <TrackParcel order={order} />
          {(order.status === 'delivered' || order.status === 'refunded') && <BuyAgain order={order} />}
        </div>
      </footer>
    </article>
  );
};
