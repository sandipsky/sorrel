// API_ENDPOINTS §2.5–2.6 — checkout works on the current bag; each step answers with the updated Cart.
import { apiClient } from '@/lib';
import type { ICart, IOrder, IShippingMethod } from '@/types';
import type { IAddressBody, ICheckoutResult, IContactBody, IPayBody, IPaymentMethod } from './checkout.types';

export const setContact = async (body: IContactBody) => (await apiClient.put<ICart>('/checkout/contact', body)).data;

/** Validates the address (422 with `shipping.postalCode`-style fields) and recalculates tax. */
export const setAddress = async (body: IAddressBody) => (await apiClient.put<ICart>('/checkout/address', body)).data;

export const getShippingMethods = async () =>
  (await apiClient.get<{ results: IShippingMethod[] }>('/checkout/shipping-methods')).data.results;

export const setShippingMethod = async (id: string) =>
  (await apiClient.put<ICart>('/checkout/shipping-method', { id })).data;

export const getPaymentMethods = async () =>
  (await apiClient.get<{ results: IPaymentMethod[] }>('/checkout/payment-methods')).data.results;

/**
 * Places the order and starts the payment. The same Idempotency-Key always returns the same
 * order, so a retried request after a timeout can't charge twice.
 */
export const completeCheckout = async ({ idempotencyKey, ...body }: IPayBody & { idempotencyKey: string }) =>
  (await apiClient.post<ICheckoutResult>('/checkout/complete', body, { headers: { 'Idempotency-Key': idempotencyKey } }))
    .data;

/**
 * The order and its customer-facing status. A guest needs the order's token; a signed-in
 * customer can read their own without it. Polled while the payment settles.
 */
export const getOrderStatus = async (number: string, token?: string) =>
  (await apiClient.get<IOrder>(`/orders/${encodeURIComponent(number)}/status`, { params: { token } })).data;

/** A fresh payment for an order whose payment failed or never finished. */
export const retryPayment = async ({ number, token, ...body }: IPayBody & { number: string; token?: string }) =>
  (
    await apiClient.post<ICheckoutResult>(`/orders/${encodeURIComponent(number)}/retry-payment`, body, {
      params: { token },
    })
  ).data;
