import { createFileRoute } from '@tanstack/react-router';
import { CheckoutLayout } from '@/components/layout';

// Layout route: the minimal header, no site navigation. "_checkout" stays out of the URL.
export const Route = createFileRoute('/_checkout')({
  component: CheckoutLayout,
});
