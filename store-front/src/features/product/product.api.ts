// API_ENDPOINTS §2.2 and §2.9 — one product, its reviews and size guide.
import { apiClient } from '@/lib';
import type { IProduct, IProductSummary } from '@/types';
import type { IReviewBody, IReviewSort, IReviewsPage, ISizeGuide } from './product.types';

export const getProduct = async (slug: string) => (await apiClient.get<IProduct>(`/products/${slug}`)).data;

/** Up to four cards. */
export const getRelated = async (slug: string) =>
  (await apiClient.get<{ results: IProductSummary[] }>(`/products/${slug}/related`)).data.results;

export const getReviews = async (
  slug: string,
  params: {
    sort?: IReviewSort;
    rating?: number;
    cursor?: string | null;
    limit?: number;
  } = {},
) =>
  (
    await apiClient.get<IReviewsPage>(`/products/${slug}/reviews`, {
      params: { ...params, cursor: params.cursor ?? undefined },
    })
  ).data;

/** Customers who bought it only (403 permission_denied otherwise). Held for moderation. */
export const createReview = async (slug: string, body: IReviewBody) =>
  (await apiClient.post<{ id: string; status: 'pending'; message: string }>(`/products/${slug}/reviews`, body)).data;

/** One vote per visitor; repeating it changes nothing. */
export const markHelpful = async (reviewId: string) =>
  (await apiClient.post<{ helpfulCount: number }>(`/reviews/${reviewId}/helpful`)).data;

/** "Email me when it's back" for a sold-out size. */
export const notifyWhenBack = async (slug: string, body: { variantId: string; email: string }) => {
  await apiClient.post(`/products/${slug}/notify`, body);
};

export const getSizeGuide = async (id: string) => (await apiClient.get<ISizeGuide>(`/size-guides/${id}`)).data;
