import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { getAnnouncement, getNavigation, getPage, getStoreConfig, sendContact, subscribe } from './content.api';

const CONTENT_STALE = 10 * 60 * 1000;

export const contentKeys = {
  navigation: ['content', 'navigation'] as const,
  announcement: ['content', 'announcement'] as const,
  page: (slug: string) => ['content', 'page', slug] as const,
  config: ['content', 'config'] as const,
};

export const navigationQuery = () =>
  queryOptions({
    queryKey: contentKeys.navigation,
    queryFn: getNavigation,
    staleTime: CONTENT_STALE,
  });

export const announcementQuery = () =>
  queryOptions({
    queryKey: contentKeys.announcement,
    queryFn: getAnnouncement,
    staleTime: CONTENT_STALE,
  });

export const pageQuery = (slug: string) =>
  queryOptions({
    queryKey: contentKeys.page(slug),
    queryFn: () => getPage(slug),
    staleTime: CONTENT_STALE,
  });

/** Currency, free-shipping threshold, countries. Rarely changes. */
export const storeConfigQuery = () =>
  queryOptions({
    queryKey: contentKeys.config,
    queryFn: getStoreConfig,
    staleTime: 60 * 60 * 1000,
  });

export const useNavigation = () => useQuery(navigationQuery());
export const useAnnouncement = () => useQuery(announcementQuery());
export const useStoreConfig = () => useQuery(storeConfigQuery());

export const useSendContact = () => useMutation({ mutationFn: sendContact });
export const useSubscribe = () => useMutation({ mutationFn: subscribe });
