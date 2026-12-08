import { createFileRoute } from '@tanstack/react-router';
import { ListingPage, listingSearchSchema } from '@/features/catalog';

export const Route = createFileRoute('/_shop/shop/')({
  validateSearch: listingSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  return <ListingPage search={Route.useSearch()} />;
}
