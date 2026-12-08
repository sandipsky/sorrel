import { infiniteQueryOptions, keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import type { IDepartment } from '@/types';
import { getCategories, getListing, getSuggestions } from './catalog.api';
import type { ICategory, IListingParams } from './catalog.types';

/** Products per "Load more" page. */
export const LISTING_PAGE_SIZE = 12;

const CATALOG_STALE = 5 * 60 * 1000;

/** Drops empty values so `{ size: [] }` and `{}` share a cache entry. */
const clean = <T extends object>(params: T) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)),
  ) as T;

export const catalogKeys = {
  all: ['catalog'] as const,
  listing: (params: IListingParams) => ['catalog', 'listing', clean(params)] as const,
  products: (params: IListingParams & { limit?: number }) => ['catalog', 'products', clean(params)] as const,
  categories: ['catalog', 'categories'] as const,
  suggest: (q: string) => ['catalog', 'suggest', q] as const,
};

/** A listing, a page at a time. Route loaders call ensureInfiniteQueryData; the page calls useInfiniteQuery. */
export const listingQuery = (params: IListingParams) =>
  infiniteQueryOptions({
    queryKey: catalogKeys.listing(params),
    queryFn: ({ pageParam }) =>
      getListing({
        ...clean(params),
        cursor: pageParam,
        limit: LISTING_PAGE_SIZE,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: CATALOG_STALE,
  });

/** A fixed set of cards, for rails: "Trending now", "You may also like", search's "Popular right now". */
export const productsQuery = (params: IListingParams & { limit?: number }) =>
  queryOptions({
    queryKey: catalogKeys.products(params),
    queryFn: async () => (await getListing({ ...clean(params), limit: params.limit ?? 4 })).results,
    staleTime: CATALOG_STALE,
  });

export const useProducts = (params: IListingParams & { limit?: number }) => useQuery(productsQuery(params));

export const categoriesQuery = () =>
  queryOptions({
    queryKey: catalogKeys.categories,
    queryFn: getCategories,
    staleTime: 30 * 60 * 1000,
  });

export const useCategories = () => useQuery(categoriesQuery());

/** Search-as-you-type. Keeps the last results on screen while the next ones load. */
export const useSuggestions = (q: string) =>
  useQuery({
    queryKey: catalogKeys.suggest(q),
    queryFn: () => getSuggestions(q),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: CATALOG_STALE,
  });

/** A category's name as a department shows it: men's "Shirts & Blouses" are "Shirts". */
export const categoryLabel = (category: Pick<ICategory, 'name' | 'labelMen'>, department?: IDepartment | null) =>
  department === 'men' && category.labelMen ? category.labelMen : category.name;

/** The same, by slug, for places that only have a card's category: ProductCard's meta line. */
export const useCategoryLabel = () => {
  const { data } = useCategories();
  return (category: { slug: string; name: string }, department?: IDepartment | null) => {
    const full = data?.find((c) => c.slug === category.slug);
    return full ? categoryLabel(full, department) : category.name;
  };
};
