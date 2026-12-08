import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { IPaymentMethodId } from '@/types';
import { checkoutKeys } from '../checkout.query';
import type { ICardDetails, ICheckoutResult } from '../checkout.types';
import { providerFor } from './index';
import type { IPaymentOutcome } from './payment.types';

/**
 * Takes an order that exists (placed, or retried) through its payment: hands `next` to the
 * provider, then shows the confirmation (paid or cash on delivery) or the payment page, which
 * polls until the gateway's webhook lands. Redirect providers leave the page instead.
 */
export const usePayOrder = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return async ({ order, next }: ICheckoutResult, method: IPaymentMethodId, card?: ICardDetails): Promise<IPaymentOutcome> => {
    queryClient.setQueryData(checkoutKeys.order(order.number), order);
    let outcome: IPaymentOutcome;
    try {
      outcome = await providerFor(method).complete(next, card);
    } catch {
      // The order exists either way. The payment page shows where it stands and offers another try.
      outcome = 'processing';
    }
    if (outcome === 'confirmed') {
      await navigate({
        to: '/order/$orderNumber/confirmed',
        params: { orderNumber: order.number },
        search: { token: order.guestToken },
        replace: true,
      });
    } else if (outcome === 'processing') {
      await navigate({ to: '/checkout/payment', search: { order: order.number, token: order.guestToken }, replace: true });
    }
    return outcome;
  };
};
