import { createFileRoute, redirect } from '@tanstack/react-router';
import { AccountLayout } from '@/features/account';
import { customerQuery } from '@/features/auth';

// Signed-out visitors go to /login, and come back here once signed in.
export const Route = createFileRoute('/_shop/account')({
  beforeLoad: async ({ context, location }) => {
    const { customer } = await context.queryClient.ensureQueryData(customerQuery());
    if (!customer) throw redirect({ to: '/login', search: { redirect: location.href } });
  },
  component: AccountLayout,
});
