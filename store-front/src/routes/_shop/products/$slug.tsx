import { createFileRoute } from '@tanstack/react-router';
import { ProductPage, productSearchSchema } from '@/features/product';

export const Route = createFileRoute('/_shop/products/$slug')({
  validateSearch: productSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  const { slug } = Route.useParams();
  const { color } = Route.useSearch();
  return <ProductPage key={slug} slug={slug} color={color} />;
}
