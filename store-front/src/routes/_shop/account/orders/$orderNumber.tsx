import { createFileRoute } from '@tanstack/react-router';
import { OrderDetailPage } from '@/features/account';

export const Route = createFileRoute('/_shop/account/orders/$orderNumber')({
  component: RouteComponent,
});

function RouteComponent() {
  return <OrderDetailPage orderNumber={Route.useParams().orderNumber} />;
}
