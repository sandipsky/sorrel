import { useInfiniteQuery } from '@tanstack/react-query';
import { Button, EmptyState, HrefLink, OrderTracker, Panel, Skeleton, Status } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import type { IOrder } from '@/types';
import { usePageTitle } from '@/features/content';
import { addressLines, inProgress, orderStatus, trackerSteps } from '../account.format';
import { ordersQuery } from '../account.query';
import { OrderThumbs, TrackParcel } from './OrderCard';

const LATEST_TITLES: Partial<Record<IOrder['status'], string>> = {
  pending_payment: 'Waiting for your payment',
  confirmed: 'We’re getting it ready',
  shipped: 'On its way to you',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

const LatestOrder = ({ order }: { order: IOrder }) => {
  const status = orderStatus(order);
  return (
    <Panel as="section">
      <div className="row between wrap">
        <div>
          <p className="label muted">
            Latest order · <span className="num">{order.number}</span>
          </p>
          <h3 className="h3 mt-2">{LATEST_TITLES[order.status]}</h3>
        </div>
        <Status tone={status.tone}>{status.label}</Status>
      </div>
      {inProgress(order) && <OrderTracker steps={trackerSteps(order)} />}
      <div className="order-foot">
        <OrderThumbs order={order} />
        <div className="row">
          <Button variant="secondary" size="sm" href={`/account/orders/${order.number}`}>
            View order
          </Button>
          <TrackParcel order={order} />
        </div>
      </div>
    </Panel>
  );
};

/** /account: the latest order, then the address, sizes and preferences at a glance. */
export const AccountOverview = () => {
  usePageTitle('Your account');
  const { customer } = useCustomer();
  const orders = useInfiniteQuery(ordersQuery());
  const latest = orders.data?.pages[0]?.results[0];

  if (!customer) return null;
  const address = customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0];
  const { tops, bottoms } = customer.sizes;
  const { newCollections, restockAlerts } = customer.preferences;

  return (
    <section className="stack stack-6" aria-labelledby="overview-title">
      <h2 className="visually-hidden" id="overview-title">
        Overview
      </h2>

      {orders.isPending ? (
        <Skeleton height={220} />
      ) : latest ? (
        <LatestOrder order={latest} />
      ) : (
        <Panel>
          <EmptyState
            icon="package"
            as="h3"
            title="No orders yet"
            action={<Button href="/shop?collection=new">Shop new arrivals</Button>}
          >
            Your orders, tracking and returns will live here.
          </EmptyState>
        </Panel>
      )}

      <div className="account-tiles">
        <Panel
          title={<h3 className="label muted">Default address</h3>}
          action={
            <HrefLink className="link small" href="/account/addresses">
              {address ? 'Edit' : 'Add'}
            </HrefLink>
          }
        >
          {address ? (
            <p>
              {addressLines(address)
                .slice(0, 3)
                .map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
            </p>
          ) : (
            <p className="muted">No saved address yet. Add one to check out faster.</p>
          )}
        </Panel>

        <Panel
          title={<h3 className="label muted">Your sizes</h3>}
          action={
            <HrefLink className="link small" href="/account/profile">
              Edit
            </HrefLink>
          }
        >
          {tops || bottoms ? (
            <p>
              {tops && (
                <>
                  Tops <strong>{tops}</strong>
                </>
              )}
              {tops && bottoms && ' · '}
              {bottoms && (
                <>
                  Bottoms <strong>{bottoms}</strong>
                </>
              )}
            </p>
          ) : (
            <p className="muted">Not saved yet.</p>
          )}
          <p className="small muted mt-2">We’ll preselect these as you shop.</p>
        </Panel>

        <Panel
          title={<h3 className="label muted">Emails</h3>}
          action={
            <HrefLink className="link small" href="/account/profile">
              Manage
            </HrefLink>
          }
        >
          <p>
            New collections <strong>{newCollections ? 'on' : 'off'}</strong>
            <br />
            Restock alerts <strong>{restockAlerts ? 'on' : 'off'}</strong>
          </p>
          <p className="small muted mt-2">Order updates are always sent.</p>
        </Panel>
      </div>

      <Panel tone="sunken" className="account-credit">
        <div>
          <span className="eyebrow">Repairs for life</span>
          <h3 className="h3 mt-3">Something need mending?</h3>
          <p className="muted mt-2">
            Book a free repair on anything you’ve bought from us. We send the label; you get it back in about two weeks.
          </p>
        </div>
        <Button variant="secondary" href="/help">
          Book a repair
        </Button>
      </Panel>
    </section>
  );
};
