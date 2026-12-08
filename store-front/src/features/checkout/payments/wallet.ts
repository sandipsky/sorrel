import type { IPaymentProvider } from './payment.types';
import { completeByRedirect } from './redirect';

export const walletProvider: IPaymentProvider = {
  id: 'wallet',
  actionLabel: () => 'Continue to your wallet',
  icon: 'wallet',
  collectsCard: false,
  note: 'You’ll approve the payment with your wallet provider, then come straight back here.',
  complete: (next) => completeByRedirect(next),
};
