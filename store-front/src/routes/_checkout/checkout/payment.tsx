import { createFileRoute } from '@tanstack/react-router';
import { PaymentReturnPage, paymentReturnSearchSchema } from '@/features/checkout';

// Where the gateway sends the shopper back: polls the order until the payment settles.
export const Route = createFileRoute('/_checkout/checkout/payment')({
  validateSearch: paymentReturnSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { order, token } = Route.useSearch();
  return <PaymentReturnPage order={order} token={token} />;
}
