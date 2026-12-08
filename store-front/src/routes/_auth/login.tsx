import { createFileRoute, redirect } from '@tanstack/react-router';
import { LoginPage, customerQuery, loginSearchSchema } from '@/features/auth';

// Signed-in visitors skip straight to where they were going.
export const Route = createFileRoute('/_auth/login')({
  validateSearch: loginSearchSchema,
  beforeLoad: async ({ context, search }) => {
    const { customer } = await context.queryClient.ensureQueryData(customerQuery());
    if (customer) throw redirect({ href: search.redirect ?? '/account' });
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { redirect: redirectTo, tab } = Route.useSearch();
  return <LoginPage redirect={redirectTo} tab={tab} />;
}
