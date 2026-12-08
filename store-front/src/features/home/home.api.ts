// API_ENDPOINTS §2.3 — the home page's content.
import { apiClient } from '@/lib';
import type { IHomeContent, IHomeReview } from './home.types';

/** Only the enabled sections, in order. */
export const getHome = async () => (await apiClient.get<IHomeContent>('/content/home')).data;

/** A few reviews of the product the reviews section features. */
export const getFeaturedReviews = async (slug: string, limit = 3) =>
  (await apiClient.get<{ results: IHomeReview[] }>(`/products/${slug}/reviews`, { params: { limit } }))
    .data.results;
