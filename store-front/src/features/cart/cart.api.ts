// API_ENDPOINTS §2.4 — the bag. Every endpoint returns the whole updated Cart, totals included.
import { apiClient } from '@/lib';
import type { ICart } from '@/types';

export const getCart = async () => (await apiClient.get<ICart>('/cart')).data;

/** Adds the variant, or increases its line. 409 out_of_stock if there isn't enough. */
export const addLine = async ({ variantId, quantity = 1 }: { variantId: string; quantity?: number }) =>
  (await apiClient.post<ICart>('/cart/lines', { variantId, quantity })).data;

/** Change the quantity, or the variant (size or colour). Changing to a size already in the bag merges the lines. */
export const updateLine = async ({ lineId, ...body }: { lineId: string; quantity?: number; variantId?: string }) =>
  (await apiClient.patch<ICart>(`/cart/lines/${lineId}`, body)).data;

export const removeLine = async (lineId: string) => (await apiClient.delete<ICart>(`/cart/lines/${lineId}`)).data;

/** 422 promo_invalid · promo_expired · promo_not_started · promo_minimum · promo_used_up · promo_not_applicable */
export const applyPromo = async (code: string) => (await apiClient.post<ICart>('/cart/promo', { code })).data;

export const removePromo = async () => (await apiClient.delete<ICart>('/cart/promo')).data;

export const updateNotes = async (body: { giftNote?: string; orderNote?: string }) =>
  (await apiClient.patch<ICart>('/cart', body)).data;
