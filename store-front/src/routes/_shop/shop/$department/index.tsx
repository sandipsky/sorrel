import { createFileRoute } from '@tanstack/react-router';
import { ListingPage, listingSearchSchema } from '@/features/catalog';

export const Route = createFileRoute('/_shop/shop/$department/')({
  validateSearch: listingSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  return <ListingPage department={Route.useParams().department} search={Route.useSearch()} />;
}
