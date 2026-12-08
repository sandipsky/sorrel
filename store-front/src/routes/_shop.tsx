import { createFileRoute } from '@tanstack/react-router';
import { ShopLayout } from '@/components/layout';

// Layout route: wraps every page in src/routes/_shop/ in the shop's frame.
// The leading underscore keeps "_shop" out of the URL.
export const Route = createFileRoute('/_shop')({
  component: ShopLayout,
});
