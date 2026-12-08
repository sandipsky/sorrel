import type { ICursorPage, IRatingSummary } from '@/types';

export type IReviewFit = 'small' | 'true' | 'large';
export type IReviewSort = 'newest' | 'helpful' | 'highest' | 'lowest';

export interface IReview {
  id: string;
  rating: number;
  title: string;
  body: string;
  /** "Maya L." */
  author: string;
  verifiedBuyer: boolean;
  sizeBought: string | null;
  fit: IReviewFit;
  helpfulCount: number;
  createdAt: string;
}

/** GET /products/{slug}/reviews: a page of reviews, with the summary and star breakdown. */
export interface IReviewsPage extends ICursorPage<IReview> {
  rating: IRatingSummary;
  breakdown: { rating: number; count: number }[];
}

export interface IReviewBody {
  rating: number;
  title: string;
  body: string;
  fit: IReviewFit;
}

/** GET /size-guides/{id}. Measurements are in `unit`; the page converts to centimetres. */
export interface ISizeGuide {
  id: string;
  name: string;
  unit: 'in' | 'cm';
  columns: string[];
  rows: string[][];
}
