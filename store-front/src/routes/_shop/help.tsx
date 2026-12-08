import { createFileRoute } from '@tanstack/react-router';
import { HelpPage } from '@/features/content';

export const Route = createFileRoute('/_shop/help')({
  component: HelpPage,
});
