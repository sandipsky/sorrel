import { createFileRoute } from '@tanstack/react-router';
import { ListingPage, searchPageSchema } from '@/features/catalog';

export const Route = createFileRoute('/_shop/search')({
  validateSearch: searchPageSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { q, ...search } = Route.useSearch();
  return <ListingPage q={q ?? ''} search={search} />;
}
