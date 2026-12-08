import { useState } from 'react';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { Button, Chip, EmptyState, Progress, Rating, Select, Skeleton, Status } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import { formatDate, plural, toApiError } from '@/lib';
import { toast } from '@/stores';
import type { IProduct } from '@/types';
import { reviewsQuery, useMarkHelpful } from '../product.query';
import type { IReview, IReviewFit, IReviewSort } from '../product.types';
import { FitScale } from './FitScale';
import { ReviewForm } from './ReviewForm';
import './Reviews.scss';

const SORTS: { value: IReviewSort; label: string }[] = [
  { value: 'helpful', label: 'Most helpful' },
  { value: 'newest', label: 'Newest' },
  { value: 'highest', label: 'Highest rated' },
  { value: 'lowest', label: 'Lowest rated' },
];

const FIT_TEXT: Record<IReviewFit, string> = { small: 'runs small', true: 'true to size', large: 'runs large' };

const ReviewItem = ({ review }: { review: IReview }) => {
  const helpful = useMarkHelpful();
  const [count, setCount] = useState<number>();
  const voted = count !== undefined;

  const vote = () =>
    helpful.mutate(review.id, {
      onSuccess: ({ helpfulCount }) => setCount(helpfulCount),
      onError: (e) => toast(toApiError(e).message),
    });

  const bought = [review.sizeBought && `Size ${review.sizeBought}`, `Fit: ${FIT_TEXT[review.fit]}`].filter(Boolean);

  return (
    <article className="review">
      <header className="review-head">
        <Rating value={review.rating} />
        <time className="small muted" dateTime={review.createdAt}>
          {formatDate(review.createdAt)}
        </time>
      </header>
      <h3 className="h4">{review.title}</h3>
      <p>{review.body}</p>
      <footer className="review-foot">
        <span>
          <strong>{review.author}</strong> {review.verifiedBuyer && <Status tone="success">Verified buyer</Status>}
        </span>
        <span className="small muted">{bought.join(' · ')}</span>
        <span className="review-helpful small">
          <span className="muted">Helpful?</span>
          <button
            type="button"
            className="link"
            onClick={vote}
            disabled={voted || helpful.isPending}
            aria-pressed={voted}
          >
            Yes ({count ?? review.helpfulCount})
          </button>
        </span>
      </footer>
    </article>
  );
};

/** The mockup's `.reviews`: score and breakdown on the left, the reviews on the right. Loads more on demand. */
export const Reviews = ({ product }: { product: IProduct }) => {
  const { isSignedIn } = useCustomer();
  const [sort, setSort] = useState<IReviewSort>('helpful');
  const [rating, setRating] = useState<number>();
  const [writing, setWriting] = useState(false);
  const query = useInfiniteQuery({ ...reviewsQuery(product.slug, { sort, rating }), placeholderData: keepPreviousData });

  const first = query.data?.pages[0];
  const reviews = query.data?.pages.flatMap((p) => p.results) ?? [];
  const total = first?.total ?? 0;
  const summary = first?.rating ?? product.rating;
  const breakdown = first?.breakdown ?? [];
  const published = breakdown.reduce((sum, b) => sum + b.count, 0);

  const writeButton = isSignedIn ? (
    <Button variant="secondary" block className="mt-8" onClick={() => setWriting(true)}>
      Write a review
    </Button>
  ) : (
    <Button
      variant="secondary"
      block
      className="mt-8"
      href={`/login?redirect=${encodeURIComponent(`/products/${product.slug}`)}`}
    >
      Sign in to write a review
    </Button>
  );

  return (
    <section className="section rule" id="reviews" aria-labelledby="reviews-title">
      <div className="container reviews">
        <aside className="reviews-summary">
          <span className="eyebrow">Reviews</span>
          <h2 className="h1" id="reviews-title">
            What people <em>say</em>
          </h2>

          {summary.count > 0 && (
            <div className="reviews-score">
              <p className="display-l num">{summary.average.toFixed(1)}</p>
              <div>
                <Rating value={summary.average} size="lg" />
                <p className="small muted">Based on {plural(summary.count, 'review')}</p>
              </div>
            </div>
          )}

          {published > 0 && (
            <ul className="histogram" aria-label="Rating breakdown">
              {breakdown.map((b) => (
                <li key={b.rating}>
                  <span className="num">{b.rating}</span>
                  <Progress value={b.count} max={published} label={`${b.rating}-star reviews`} />
                  <span className="num muted">{b.count}</span>
                </li>
              ))}
            </ul>
          )}

          <FitScale value={product.details.fitScale} heading="How it fits" />
          {writeButton}
        </aside>

        <div className="reviews-list">
          {query.isPending ? (
            <div className="stack">
              <Skeleton height={140} />
              <Skeleton height={140} />
            </div>
          ) : published === 0 ? (
            <EmptyState icon="star" as="h3" title="No reviews yet">
              Bought this? Tell others how it wears.
            </EmptyState>
          ) : (
            <>
              <div className="reviews-toolbar">
                <div className="reviews-chips">
                  <Chip size="sm" selected={rating === undefined} count={published} onClick={() => setRating(undefined)}>
                    All
                  </Chip>
                  {breakdown
                    .filter((b) => b.count > 0)
                    .map((b) => (
                      <Chip
                        key={b.rating}
                        size="sm"
                        selected={rating === b.rating}
                        count={b.count}
                        onClick={() => setRating(rating === b.rating ? undefined : b.rating)}
                      >
                        {b.rating} {b.rating === 1 ? 'star' : 'stars'}
                      </Chip>
                    ))}
                </div>
                <Select
                  bare
                  aria-label="Sort reviews"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as IReviewSort)}
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div aria-busy={query.isFetching} className={query.isPlaceholderData ? 'is-loading' : undefined}>
                {reviews.map((r) => (
                  <ReviewItem key={r.id} review={r} />
                ))}
              </div>

              <div className="reviews-more">
                <p className="small muted">
                  Showing <span className="num">{reviews.length}</span> of <span className="num">{total}</span>{' '}
                  {total === 1 ? 'review' : 'reviews'}
                </p>
                {query.hasNextPage && (
                  <Button variant="secondary" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
                    Show more reviews
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {isSignedIn && (
        <ReviewForm open={writing} onClose={() => setWriting(false)} slug={product.slug} productName={product.name} />
      )}
    </section>
  );
};
