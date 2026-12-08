import { createFileRoute } from '@tanstack/react-router';
import { ConfirmationPage, confirmationSearchSchema } from '@/features/checkout';

// In the shop frame, as in mockup/order-confirmation.html: the order is placed, so the full header is back.
export const Route = createFileRoute('/_shop/order/$orderNumber/confirmed')({
  validateSearch: confirmationSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { orderNumber } = Route.useParams();
  const { token } = Route.useSearch();
  return <ConfirmationPage orderNumber={orderNumber} token={token} />;
}
