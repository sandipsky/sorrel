import { createFileRoute } from '@tanstack/react-router';
import { ResetPasswordPage, tokenSearchSchema } from '@/features/auth';

export const Route = createFileRoute('/_auth/reset-password')({
  validateSearch: tokenSearchSchema,
  component: RouteComponent,
});

function RouteComponent() {
  return <ResetPasswordPage token={Route.useSearch().token} />;
}
