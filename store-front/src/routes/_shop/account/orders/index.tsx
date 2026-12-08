import { createFileRoute } from '@tanstack/react-router';
import { OrdersPage, ordersSearchSchema } from '@/features/account';

export const Route = createFileRoute('/_shop/account/orders/')({
  validateSearch: ordersSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  return <OrdersPage page={Route.useSearch().page} />;
}
