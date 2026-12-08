import { createFileRoute } from '@tanstack/react-router';
import { AuthLayout } from '@/features/auth';

// Layout route: the split sign-in frame. "_auth" stays out of the URL.
export const Route = createFileRoute('/_auth')({
  component: AuthLayout,
});
