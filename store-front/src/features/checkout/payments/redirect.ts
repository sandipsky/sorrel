import type { ICheckoutNext } from '../checkout.types';
import type { IPaymentOutcome } from './payment.types';

/** Providers that take payment on their own page, then send the shopper back to /checkout/payment. */
export const completeByRedirect = async (next: ICheckoutNext): Promise<IPaymentOutcome> => {
  if (next.type === 'confirmed') return 'confirmed';
  if (next.type === 'client_secret') return 'processing';
  window.location.assign(next.url);
  return 'redirecting';
};
