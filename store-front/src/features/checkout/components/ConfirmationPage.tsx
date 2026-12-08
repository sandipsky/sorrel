import { LineItem, ProductCard, ProductGrid, Totals } from '@/components/commerce';
import { Alert, Button, EmptyState, HrefLink, Icon, OrderTracker, Panel, Skeleton, Status } from '@/components/ui';
import type { IStatusTone, ITrackerStep } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import { useProducts } from '@/features/catalog';
import { formatDate, plural, statusOf, toApiError } from '@/lib';
import type { IAddress, IOrder, IOrderStatus } from '@/types';
import { usePageTitle } from '@/features/content';
import { useOrderStatus } from '../checkout.query';
import { countryName, regionName } from '../regions';
import { ConfirmationHeader } from './ConfirmationHeader';
import { CreateAccountPrompt } from './CreateAccountPrompt';
import './Confirmation.scss';

const STATUS: Record<IOrderStatus, { label: string; tone: IStatusTone }> = {
  pending_payment: { label: 'Awaiting payment', tone: 'warning' },
  confirmed: { label: 'Preparing', tone: 'info' },
  shipped: { label: 'On its way', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'neutral' },
};

const trackerSteps = (order: IOrder): ITrackerStep[] => {
  const placed = formatDate(order.placedAt, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const reached = { pending_payment: 0, confirmed: 1, shipped: 2, delivered: 3 }[order.status as string] ?? 1;
  const state = (i: number): ITrackerStep['state'] => (i < reached ? 'done' : i === reached ? 'current' : 'todo');
  return [
    { label: 'Confirmed', detail: reached === 0 ? 'Waiting for payment' : placed, state: reached === 0 ? 'current' : 'done' },
    { label: 'Packing', detail: 'Within 24 hours', state: state(1) },
    {
      label: 'On its way',
      detail: order.tracking ? `${order.tracking.carrier} · ${order.tracking.number}` : 'Tracking by email',
      state: state(2),
    },
    { label: 'Delivered', detail: order.shippingMethod.description, state: reached === 3 ? 'done' : 'todo' },
  ];
};

const AddressLines = ({ address }: { address: IAddress }) => (
  <>
    {address.firstName} {address.lastName}
    <br />
    {address.line1}
    {address.line2 && `, ${address.line2}`}
    <br />
    {address.city}, {regionName(address.country, address.region)} {address.postalCode}
    <br />
    {countryName(address.country)}
  </>
);

const sameAddress = (a: IAddress, b: IAddress) =>
  (['firstName', 'lastName', 'line1', 'line2', 'city', 'region', 'postalCode', 'country'] as const).every(
    (k) => (a[k] ?? '') === (b[k] ?? ''),
  );

const paidWith = (order: IOrder) => {
  const { method, brand, last4 } = order.payment;
  if (method === 'card') {
    const name = brand ? brand[0].toUpperCase() + brand.slice(1) : 'Card';
    return last4 ? `${name} ending ${last4}` : 'Credit or debit card';
  }
  return { paypal: 'PayPal', wallet: 'Digital wallet', cod: 'Cash on delivery' }[method];
};

/** "While you wait": a few bestsellers under the order. */
const MorePieces = () => {
  const { data } = useProducts({ collection: 'best', limit: 4 });
  if (!data?.length) return null;
  return (
    <section className="section confirm-more" aria-labelledby="confirm-more-title">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">While you wait</span>
            <h2 className="h2" id="confirm-more-title">
              Pieces that go with your <em>order</em>
            </h2>
          </div>
        </div>
        <ProductGrid columns={4}>
          {data.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ProductGrid>
      </div>
    </section>
  );
};

export interface IConfirmationPageProps {
  orderNumber: string;
  /** Lets a guest read their order. A signed-in owner doesn't need it. */
  token?: string;
}

/** /order/$orderNumber/confirmed: the receipt, what happens next, and an account offer for guests. */
export const ConfirmationPage = ({ orderNumber, token }: IConfirmationPageProps) => {
  usePageTitle(`Order ${orderNumber} confirmed`);
  const status = useOrderStatus(orderNumber, token);
  const { customer } = useCustomer();
  const order = status.data;

  if (status.isPending) {
    return (
      <div className="container section stack stack-6" aria-busy="true">
        <Skeleton height={56} width={56} />
        <Skeleton height={48} width="60%" />
        <Skeleton height={240} />
      </div>
    );
  }

  if (status.isError || !order) {
    const missing = statusOf(status.error) === 404;
    return (
      <div className="container section">
        <EmptyState
          icon="package"
          title={missing ? 'We couldn’t find that order' : 'We couldn’t load your order'}
          action={
            missing ? (
              <Button href={customer ? '/account/orders' : '/help'}>{customer ? 'Your orders' : 'Get help'}</Button>
            ) : (
              <Button onClick={() => void status.refetch()}>Try again</Button>
            )
          }
        >
          {missing
            ? 'Check the link in your confirmation email, or sign in to see your orders.'
            : toApiError(status.error).message}
        </EmptyState>
      </div>
    );
  }

  const isOwner = !!customer && order.customerId === customer.id;
  const failed = order.payment.status === 'failed';
  const badge = STATUS[order.status];

  return (
    <>
      <div className="container">
        <ConfirmationHeader order={order} isOwner={isOwner} />

        {failed && (
          <Alert tone="danger" role="alert" title="The payment for this order didn’t go through." className="mb-8">
            Nothing was charged.{' '}
            <HrefLink
              className="link"
              href={`/checkout/payment?order=${encodeURIComponent(order.number)}${token ? `&token=${token}` : ''}`}
            >
              Pay for this order
            </HrefLink>
          </Alert>
        )}

        <div className="confirm-grid">
          <div className="confirm-main">
            <Panel as="section">
              <div className="row row--between row--wrap">
                <h2 className="h4">
                  {order.shippingMethod.name} <span className="muted">· {order.shippingMethod.description}</span>
                </h2>
                <Status tone={badge.tone}>{badge.label}</Status>
              </div>
              {!failed && order.status !== 'cancelled' && order.status !== 'refunded' && (
                <OrderTracker steps={trackerSteps(order)} />
              )}
            </Panel>

            <Panel
              as="section"
              title="What you ordered"
              action={<span className="small muted">{plural(order.totals.itemCount, 'item')}</span>}
            >
              <div className="confirm-items">
                {order.lines.map((line) => (
                  <LineItem key={line.id} line={line} variant="mini" />
                ))}
              </div>
            </Panel>

            <Panel as="section" className="confirm-facts">
              <div>
                <h3 className="label">Delivering to</h3>
                <p>
                  <AddressLines address={order.shippingAddress} />
                </p>
              </div>
              <div>
                <h3 className="label">Shipping method</h3>
                <p>
                  {order.shippingMethod.name}
                  <br />
                  {order.shippingMethod.description}
                </p>
              </div>
              <div>
                <h3 className="label">{order.payment.method === 'cod' ? 'Paying with' : 'Paid with'}</h3>
                <p>
                  {paidWith(order)}
                  <br />
                  {sameAddress(order.billingAddress, order.shippingAddress) ? (
                    'Billing same as delivery'
                  ) : (
                    <AddressLines address={order.billingAddress} />
                  )}
                </p>
              </div>
            </Panel>

            {!customer && !order.customerId && <CreateAccountPrompt order={order} />}
          </div>

          <aside className="confirm-aside">
            <Panel as="section" title="Payment summary">
              <Totals totals={order.totals} promoCode={order.promoCode} shippingLabel={order.shippingMethod.name} final />
            </Panel>
            <Panel as="section" title="Need to change something?">
              <nav className="confirm-help" aria-label="Order help">
                {isOwner && (
                  <HrefLink href={`/account/orders/${order.number}`}>
                    <Icon name="edit" /> Manage this order <Icon name="chevron-right" size="sm" />
                  </HrefLink>
                )}
                <HrefLink href="/pages/returns">
                  <Icon name="returns" /> How returns work <Icon name="chevron-right" size="sm" />
                </HrefLink>
                <HrefLink href="/help">
                  <Icon name="chat" /> Contact us <Icon name="chevron-right" size="sm" />
                </HrefLink>
              </nav>
            </Panel>
          </aside>
        </div>
      </div>
      <MorePieces />
    </>
  );
};
