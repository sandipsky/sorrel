import { createFileRoute } from '@tanstack/react-router';
import { VerifyEmailPage, tokenSearchSchema } from '@/features/auth';

export const Route = createFileRoute('/_auth/verify-email')({
  validateSearch: tokenSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  return <VerifyEmailPage token={Route.useSearch().token} />;
}
