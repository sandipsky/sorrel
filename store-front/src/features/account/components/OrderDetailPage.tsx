import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineItem, Totals } from '@/components/commerce';
import { Alert, Button, EmptyState, HrefLink, LinkArrow, OrderTracker, Panel, Skeleton, Status } from '@/components/ui';
import { formatDate, statusOf, toApiError } from '@/lib';
import type { IAddress, IOrder } from '@/types';
import { usePageTitle } from '@/features/content';
import { addressLines, orderStatus, paymentLabel, returnRequested, trackerSteps } from '../account.format';
import { orderQuery } from '../account.query';
import { BuyAgain, TrackParcel } from './OrderCard';
import { ReturnRequestModal } from './ReturnRequestModal';

const dateTime = (iso: string) =>
  formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const AddressBlock = ({ address }: { address: IAddress }) => (
  <address>
    {addressLines(address).map((line, i) => (
      <span key={i}>
        {i > 0 && <br />}
        {line}
      </span>
    ))}
    {address.phone && (
      <>
        <br />
        {address.phone}
      </>
    )}
  </address>
);

const PAYMENT_STATUS: Record<IOrder['payment']['status'], string> = {
  pending: 'Not paid yet',
  processing: 'Processing',
  paid: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
};

const OrderDetail = ({ order }: { order: IOrder }) => {
  const [returning, setReturning] = useState(false);
  const status = orderStatus(order);
  const returned = returnRequested(order);
  const showTracker = order.status !== 'cancelled' && order.status !== 'refunded';

  return (
    <section className="order-detail" aria-labelledby="order-title">
      <LinkArrow href="/account/orders" direction="left">
        All orders
      </LinkArrow>

      <div className="order-detail-head">
        <div>
          <h2 className="h2" id="order-title">
            Order <span className="num">{order.number}</span>
          </h2>
          <p className="small muted mt-2">Placed {dateTime(order.placedAt)}</p>
        </div>
        <Status tone={status.tone}>{status.label}</Status>
      </div>

      {returned && (
        <Alert tone="info" title="Return requested.">
          We’ve emailed your prepaid label. Your refund goes back to {paymentLabel(order.payment)} once it arrives.
        </Alert>
      )}

      {showTracker && (
        <Panel>
          <OrderTracker steps={trackerSteps(order)} />
          {order.tracking && (
            <div className="order-foot">
              <span className="small muted">
                {order.tracking.carrier} · <span className="num">{order.tracking.number}</span>
              </span>
              <TrackParcel order={order} />
            </div>
          )}
        </Panel>
      )}

      <Panel title={<h3 className="h4">Items</h3>}>
        {order.lines.map((line) => (
          <LineItem key={line.id} line={line} variant="mini" />
        ))}
        <Totals
          className="mt-6"
          totals={order.totals}
          promoCode={order.promoCode}
          shippingLabel={order.shippingMethod.name}
          final
        />
      </Panel>

      <div className="order-detail-grid">
        <Panel title={<h3 className="label muted">Delivery address</h3>}>
          <AddressBlock address={order.shippingAddress} />
        </Panel>
        <Panel title={<h3 className="label muted">Billing address</h3>}>
          <AddressBlock address={order.billingAddress} />
        </Panel>
        <Panel title={<h3 className="label muted">Payment &amp; delivery</h3>}>
          <p>{paymentLabel(order.payment)}</p>
          <p className="small muted">{PAYMENT_STATUS[order.payment.status]}</p>
          <p className="mt-4">{order.shippingMethod.name}</p>
          <p className="small muted">{order.shippingMethod.description}</p>
        </Panel>
      </div>

      {order.timeline.length > 0 && (
        <Panel title={<h3 className="h4">History</h3>}>
          <ol className="order-detail-timeline">
            {order.timeline.map((event, i) => (
              <li key={`${event.kind}-${i}`}>
                <span>{event.title}</span>
                <time dateTime={event.at}>{dateTime(event.at)}</time>
              </li>
            ))}
          </ol>
        </Panel>
      )}

      <div className="row wrap">
        {order.canReturn && !returned && (
          <Button variant="secondary" onClick={() => setReturning(true)}>
            Start a return
          </Button>
        )}
        {(order.status === 'delivered' || order.status === 'refunded') && <BuyAgain order={order} />}
        <span className="small muted">
          Something not right?{' '}
          <HrefLink className="link" href="/help">
            Contact us
          </HrefLink>
        </span>
      </div>

      {order.canReturn && <ReturnRequestModal order={order} open={returning} onClose={() => setReturning(false)} />}
    </section>
  );
};

export interface IOrderDetailPageProps {
  orderNumber: string;
}

/** /account/orders/$orderNumber: everything about one order, with tracking and returns. */
export const OrderDetailPage = ({ orderNumber }: IOrderDetailPageProps) => {
  usePageTitle(`Order ${orderNumber}`);
  const query = useQuery(orderQuery(orderNumber));

  if (query.isPending) {
    return (
      <div className="stack stack-6" aria-hidden="true">
        <Skeleton height={48} width="40%" />
        <Skeleton height={160} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (query.isError) {
    return statusOf(query.error) === 404 ? (
      <EmptyState
        icon="package"
        title="We couldn’t find that order"
        action={<Button href="/account/orders">See all orders</Button>}
      >
        There’s no order {orderNumber} on this account. Check the number in your confirmation email.
      </EmptyState>
    ) : (
      <Alert tone="danger" role="alert">
        {toApiError(query.error).message}
      </Alert>
    );
  }

  return <OrderDetail order={query.data} />;
};
