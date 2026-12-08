import type { IPaymentProvider } from './payment.types';

export const codProvider: IPaymentProvider = {
  id: 'cod',
  actionLabel: (total) => `Place order · ${total}`,
  icon: 'cash',
  collectsCard: false,
  note: 'Pay the courier in cash or by card when your order arrives.',
  complete: async () => 'confirmed',
};
