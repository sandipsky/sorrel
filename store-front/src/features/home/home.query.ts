import { queryOptions, useQuery } from '@tanstack/react-query';
import { getFeaturedReviews, getHome } from './home.api';

const HOME_STALE = 10 * 60 * 1000;

export const homeKeys = {
  home: ['home'] as const,
  reviews: (slug: string) => ['home', 'reviews', slug] as const,
};

export const homeQuery = () => queryOptions({ queryKey: homeKeys.home, queryFn: getHome, staleTime: HOME_STALE });

export const useHome = () => useQuery(homeQuery());

export const featuredReviewsQuery = (slug: string) =>
  queryOptions({ queryKey: homeKeys.reviews(slug), queryFn: () => getFeaturedReviews(slug), staleTime: HOME_STALE });

export const useFeaturedReviews = (slug: string | undefined) =>
  useQuery({ ...featuredReviewsQuery(slug ?? ''), enabled: !!slug });
