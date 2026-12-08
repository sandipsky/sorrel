import { createFileRoute } from '@tanstack/react-router';
import { ContentPage } from '@/features/content';

// Shipping, returns, privacy, terms: whatever GET /pages/{slug} has.
export const Route = createFileRoute('/_shop/pages/$slug')({
  component: RouteComponent,
});

function RouteComponent() {
  return <ContentPage slug={Route.useParams().slug} />;
}
