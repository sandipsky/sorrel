import { QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

/** A 4xx won't go better the second time; a network error or 5xx might. */
const shouldRetry = (failureCount: number, error: unknown) => {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status && status >= 400 && status < 500) return false;
  return failureCount < 1;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // data counts as "fresh" for 1 minute -> no refetch on remount
      gcTime: 5 * 60 * 1000, // unused cache entries are dropped after 5 minutes
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
