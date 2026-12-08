import { createFileRoute } from '@tanstack/react-router';
import { ListingPage, listingSearchSchema } from '@/features/catalog';

// A fixed segment, so it wins over $department.
export const Route = createFileRoute('/_shop/shop/sale')({
  validateSearch: listingSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  return <ListingPage sale search={Route.useSearch()} />;
}
