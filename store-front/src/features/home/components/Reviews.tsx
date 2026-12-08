import { Link } from '@tanstack/react-router';
import { Rating } from '@/components/ui';
import { useProduct } from '@/features/product';
import { useFeaturedReviews } from '../home.query';
import type { IReviewsSection } from '../home.types';
import './Reviews.scss';

/** The mockup's `.voices`: one large quote, and three short reviews of the product it's about. */
export const Reviews = ({ section }: { section: IReviewsSection }) => {
  const { featured } = section;
  const { data: reviews = [] } = useFeaturedReviews(featured.product);
  const { data: product } = useProduct(featured.product ?? '', { enabled: !!featured.product });

  return (
    <section className="section" aria-label="Customer reviews">
      <div className="container voices">
        <figure className="voices-lead">
          <figcaption className="eyebrow plain">
            {featured.author}
            {product && ` — ${product.name}`}
          </figcaption>
          <blockquote className="h1">“{featured.quote}”</blockquote>
          {product && (
            <Link className="link small" to="/products/$slug" params={{ slug: product.slug }}>
              Shop the {product.name.toLowerCase()}
            </Link>
          )}
        </figure>
        {reviews.length > 0 && (
          <ul className="voices-list">
            {reviews.map((r) => (
              <li key={r.id}>
                <Rating value={r.rating} />
                <p>
                  <strong>{r.title}.</strong> {r.body}
                </p>
                <span className="eyebrow plain">
                  {r.author}
                  {product && ` — ${product.name}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
