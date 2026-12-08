import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartKeys } from '@/features/cart';
import type { ICart } from '@/types';
import {
  completeCheckout,
  getOrderStatus,
  getPaymentMethods,
  getShippingMethods,
  retryPayment,
  setAddress,
  setContact,
  setShippingMethod,
} from './checkout.api';

export const checkoutKeys = {
  all: ['checkout'] as const,
  shippingMethods: ['checkout', 'shipping-methods'] as const,
  paymentMethods: ['checkout', 'payment-methods'] as const,
  order: (number: string) => ['checkout', 'order', number] as const,
};

/** Depends on the address and the bag, so it is refetched whenever either changes (see useCheckoutStep). */
export const shippingMethodsQuery = () =>
  queryOptions({ queryKey: checkoutKeys.shippingMethods, queryFn: getShippingMethods, staleTime: 0 });

export const paymentMethodsQuery = () =>
  queryOptions({ queryKey: checkoutKeys.paymentMethods, queryFn: getPaymentMethods, staleTime: 10 * 60 * 1000 });

/** Polls every second while the payment is settling; stops once the order leaves pending_payment. */
export const orderStatusQuery = (number: string, token?: string) =>
  queryOptions({
    queryKey: checkoutKeys.order(number),
    queryFn: () => getOrderStatus(number, token),
    staleTime: 0,
    refetchInterval: (query) => (query.state.data?.status === 'pending_payment' ? 1000 : false),
  });

export const useShippingMethods = (enabled: boolean) => useQuery({ ...shippingMethodsQuery(), enabled });
export const usePaymentMethods = () => useQuery(paymentMethodsQuery());
export const useOrderStatus = (number: string | undefined, token?: string) =>
  useQuery({ ...orderStatusQuery(number ?? '', token), enabled: !!number });

/** Every checkout step answers with the updated bag: put it in the cache so the summary's totals follow. */
const useCartStep = <T,>(mutationFn: (body: T) => Promise<ICart>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKeys.all, cart);
      void queryClient.invalidateQueries({ queryKey: checkoutKeys.shippingMethods });
    },
  });
};

export const useSetContact = () => useCartStep(setContact);
export const useSetAddress = () => useCartStep(setAddress);
export const useSetShippingMethod = () => useCartStep(setShippingMethod);

/**
 * Places the order. The bag is emptied on the server, so it's refetched — but only after the
 * caller has moved on, or the checkout page would flash "Your bag is empty".
 */
export const useCompleteCheckout = () => useMutation({ mutationFn: completeCheckout });

export const useRetryPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: retryPayment,
    onSuccess: (result) => queryClient.setQueryData(checkoutKeys.order(result.order.number), result.order),
  });
};
