import { createFileRoute } from '@tanstack/react-router';
import { AboutPage } from '@/features/content';

export const Route = createFileRoute('/_shop/about')({
  component: AboutPage,
});
