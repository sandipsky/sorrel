import { createFileRoute } from '@tanstack/react-router';
import { AddressesPage } from '@/features/account';

export const Route = createFileRoute('/_shop/account/addresses')({
  component: AddressesPage,
});
