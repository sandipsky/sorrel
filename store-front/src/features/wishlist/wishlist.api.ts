// API_ENDPOINTS §2.8 — the signed-in customer's wishlist. Every call returns the whole list.
import { apiClient } from '@/lib';
import type { IProductSummary } from '@/types';

interface IWishlistResponse {
  results: IProductSummary[];
}

const list = (res: { data: IWishlistResponse }) => res.data.results;

export const getWishlist = async () => list(await apiClient.get<IWishlistResponse>('/me/wishlist'));
export const saveToWishlist = async (slug: string) =>
  list(await apiClient.put<IWishlistResponse>(`/me/wishlist/${slug}`));
export const removeFromWishlist = async (slug: string) =>
  list(await apiClient.delete<IWishlistResponse>(`/me/wishlist/${slug}`));
export const mergeWishlist = async (slugs: string[]) =>
  list(await apiClient.post<IWishlistResponse>('/me/wishlist/merge', { slugs }));
