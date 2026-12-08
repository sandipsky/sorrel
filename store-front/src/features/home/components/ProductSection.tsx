import { ProductCard, ProductGrid, ProductGridSkeleton } from '@/components/commerce';
import { Button } from '@/components/ui';
import { useProducts } from '@/features/catalog';
import { cx } from '@/lib';
import type { IProductsSection } from '../home.types';
import './ProductSection.scss';

const EYEBROW = { new: 'Popular products', best: 'Shop' } as const;

export interface IProductSectionProps {
  section: IProductsSection;
  /** Sits tight against the next section: "Trending now" above "Best selling". */
  flushBottom?: boolean;
  /** Ends with "View all products". */
  more?: boolean;
}

/** A centred heading over a row of product cards: "Trending now", "Best selling". */
export const ProductSection = ({ section, flushBottom, more }: IProductSectionProps) => {
  const limit = section.limit ?? 4;
  const { data: products, isPending, isError } = useProducts({ collection: section.collection, limit });
  const titleId = `home-${section.collection}-title`;

  // A rail that failed to load isn't worth an error message on the home page: leave it out.
  if (isError || (products && products.length === 0)) return null;

  return (
    <section className={cx('section', flushBottom && 'home-flush-bottom')} aria-labelledby={titleId}>
      <div className="container">
        <div className="home-head">
          <span className="eyebrow plain">{EYEBROW[section.collection]}</span>
          <h2 className="h1" id={titleId}>
            {section.title}
          </h2>
        </div>
        {isPending ? (
          <ProductGridSkeleton count={limit} columns={4} />
        ) : (
          <ProductGrid columns={4}>
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </ProductGrid>
        )}
        {more && (
          <p className="home-more">
            <Button variant="secondary" href={`/shop?collection=${section.collection}`}>
              View all products
            </Button>
          </p>
        )}
      </div>
    </section>
  );
};
