import type { ICardDetails, ICheckoutNext } from '../checkout.types';
import type { IPaymentOutcome, IPaymentProvider } from './payment.types';

/**
 * What the gateway's script does with its hosted fields: confirms the payment with the client
 * secret. The mock gateway takes the card number in the clear (ending 0002 declines); a real one
 * never lets the number touch our page. The webhook lands a moment later, so the caller polls.
 */
export const confirmCard = async (next: Extract<ICheckoutNext, { type: 'client_secret' }>, card: ICardDetails) => {
  const res = await fetch(next.confirmUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientSecret: next.clientSecret, cardNumber: card.number.replace(/\D/g, '') }),
  });
  if (!res.ok) throw new Error('The card payment couldn’t be started. You haven’t been charged — try again.');
};

export const cardProvider: IPaymentProvider = {
  id: 'card',
  actionLabel: (total) => `Pay ${total}`,
  marks: ['VISA', 'MASTERCARD', 'AMEX'],
  collectsCard: true,
  async complete(next, card): Promise<IPaymentOutcome> {
    if (next.type === 'confirmed') return 'confirmed';
    if (next.type === 'redirect') {
      window.location.assign(next.url);
      return 'redirecting';
    }
    if (!card) throw new Error('Enter your card details.');
    await confirmCard(next, card);
    return 'processing';
  },
};
