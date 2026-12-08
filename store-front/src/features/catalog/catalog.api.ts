// API_ENDPOINTS §2.2 — catalogue reads.
import { apiClient } from '@/lib';
import type { ICategory, IListingParams, IListingResponse, ISuggestions } from './catalog.types';

export const getListing = async (params: IListingParams & { cursor?: string | null; limit?: number }) =>
  (
    await apiClient.get<IListingResponse>('/products', {
      params: { ...params, cursor: params.cursor ?? undefined },
    })
  ).data;

export const getCategories = async () => (await apiClient.get<{ results: ICategory[] }>('/categories')).data.results;

/** Up to four product cards and the matching categories. Empty below two characters. */
export const getSuggestions = async (q: string) =>
  (await apiClient.get<ISuggestions>('/search/suggest', { params: { q } })).data;
