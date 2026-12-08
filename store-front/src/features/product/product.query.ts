import { infiniteQueryOptions, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getProduct,
  getRelated,
  getReviews,
  getSizeGuide,
  createReview,
  markHelpful,
  notifyWhenBack,
} from './product.api';
import type { IReviewBody, IReviewSort } from './product.types';

const STALE = 5 * 60 * 1000;

export const productKeys = {
  detail: (slug: string) => ['product', slug] as const,
  related: (slug: string) => ['product', slug, 'related'] as const,
  reviews: (slug: string, params: { sort?: IReviewSort; rating?: number }) =>
    ['product', slug, 'reviews', params] as const,
  sizeGuide: (id: string) => ['size-guide', id] as const,
};

/** The full product. Also prefetched by ProductCard's quick add, which needs the variants. */
export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: productKeys.detail(slug),
    queryFn: () => getProduct(slug),
    staleTime: STALE,
  });

export const useProduct = (slug: string, { enabled = true } = {}) => useQuery({ ...productQuery(slug), enabled });

export const relatedQuery = (slug: string) =>
  queryOptions({
    queryKey: productKeys.related(slug),
    queryFn: () => getRelated(slug),
    staleTime: STALE,
  });

export const reviewsQuery = (slug: string, params: { sort?: IReviewSort; rating?: number } = {}) =>
  infiniteQueryOptions({
    queryKey: productKeys.reviews(slug, params),
    queryFn: ({ pageParam }) => getReviews(slug, { ...params, cursor: pageParam, limit: 6 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: STALE,
  });

export const sizeGuideQuery = (id: string) =>
  queryOptions({
    queryKey: productKeys.sizeGuide(id),
    queryFn: () => getSizeGuide(id),
    staleTime: 60 * 60 * 1000,
  });

export const useCreateReview = (slug: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: IReviewBody) => createReview(slug, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['product', slug, 'reviews'] }),
  });
};

export const useMarkHelpful = () => useMutation({ mutationFn: markHelpful });

export const useNotifyWhenBack = (slug: string) =>
  useMutation({
    mutationFn: (body: { variantId: string; email: string }) => notifyWhenBack(slug, body),
  });
