import type { IPaymentProvider } from './payment.types';
import { completeByRedirect } from './redirect';

export const paypalProvider: IPaymentProvider = {
  id: 'paypal',
  actionLabel: () => 'Continue to PayPal',
  marks: ['PAYPAL'],
  collectsCard: false,
  note: 'After you click “Continue to PayPal” you’ll approve the payment on PayPal’s secure page, then come straight back here.',
  complete: (next) => completeByRedirect(next),
};
