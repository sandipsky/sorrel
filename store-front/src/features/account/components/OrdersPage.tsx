import { useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Alert, Button, EmptyState, Skeleton } from '@/components/ui';
import { toApiError } from '@/lib';
import { usePageTitle } from '@/features/content';
import { ordersQuery } from '../account.query';
import { OrderCard } from './OrderCard';

export interface IOrdersPageProps {
  /** ?page=: how many pages of orders are shown, so a reload or Back keeps the list as long as it was. */
  page?: number;
}

/** /account/orders: newest first, ten at a time. */
export const OrdersPage = ({ page = 1 }: IOrdersPageProps) => {
  usePageTitle('Orders');
  const navigate = useNavigate();
  const query = useInfiniteQuery(ordersQuery());
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const loaded = data?.pages.length ?? 0;

  // Catch up with ?page= after a reload: fetch pages until there are as many as the URL says.
  useEffect(() => {
    if (loaded > 0 && loaded < page && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [loaded, page, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const orders = data?.pages.flatMap((p) => p.results) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  const showMore = () =>
    void navigate({ to: '/account/orders', search: { page: loaded + 1 }, replace: true, resetScroll: false });

  return (
    <section aria-labelledby="orders-title">
      <div className="account-section-head">
        <h2 className="h2" id="orders-title">
          Orders{total > 0 && <sup className="num">{total}</sup>}
        </h2>
      </div>

      {query.isPending ? (
        <div className="stack stack-6" aria-hidden="true">
          <Skeleton height={180} />
          <Skeleton height={120} />
        </div>
      ) : query.isError ? (
        <Alert tone="danger" role="alert">
          {toApiError(query.error).message}
        </Alert>
      ) : orders.length === 0 ? (
        <EmptyState icon="package" title="No orders yet" action={<Button href="/shop">Start shopping</Button>}>
          When you place an order it shows up here, with tracking and returns.
        </EmptyState>
      ) : (
        <>
          <div className="stack stack-6">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
          {(hasNextPage || orders.length < total) && (
            <div className="account-more">
              <p className="small muted">
                Showing {orders.length} of {total}
              </p>
              <Button variant="secondary" onClick={showMore} loading={isFetchingNextPage} disabled={!hasNextPage}>
                Show more orders
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
