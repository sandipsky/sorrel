import { createFileRoute } from '@tanstack/react-router';
import { ListingPage, listingSearchSchema } from '@/features/catalog';

export const Route = createFileRoute('/_shop/shop/$department/$category')({
  validateSearch: listingSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { department, category } = Route.useParams();
  return <ListingPage department={department} category={category} search={Route.useSearch()} />;
}
