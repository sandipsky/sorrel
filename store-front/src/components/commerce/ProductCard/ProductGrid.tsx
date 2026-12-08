import { useRef, type CSSProperties, type ReactNode } from 'react';
import { IconButton, Skeleton } from '@/components/ui';
import type { IProductSummary } from '@/types';
import { ProductCard } from './ProductCard';

export interface IProductGridProps {
  /** Columns from 1025px up; 3 on tablets and 2 on phones regardless. */
  columns?: 2 | 3 | 4 | 5;
  className?: string;
  children: ReactNode;
}

/** The mockup's `.product-grid`. */
export const ProductGrid = ({ columns = 4, className, children }: IProductGridProps) => (
  <div className={['product-grid', className].filter(Boolean).join(' ')} style={{ '--cols': columns } as CSSProperties}>
    {children}
  </div>
);

/** Placeholder cards while a grid loads. */
export const ProductGridSkeleton = ({
  count = 4,
  columns = 4,
}: {
  count?: number;
  columns?: IProductGridProps['columns'];
}) => (
  <ProductGrid columns={columns}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="product-card" aria-hidden="true">
        <Skeleton ratio="4x5" className="product-card-media" />
        <Skeleton width="70%" />
        <Skeleton width="40%" className="mt-2" />
      </div>
    ))}
  </ProductGrid>
);

export interface IProductRailProps {
  products: IProductSummary[] | undefined;
  /** Cards in view from 1025px up. */
  perView?: number;
  compact?: boolean;
  /** Names the scrolling region for screen readers. */
  label: string;
  /** A section head above the rail. The previous / next buttons sit at its far end. */
  head?: ReactNode;
}

/** The mockup's `.rail`: a row of cards that scrolls sideways with snap points. No carousel library. */
export const ProductRail = ({ products, perView = 4, compact, label, head }: IProductRailProps) => {
  const railRef = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const rail = railRef.current;
    if (rail) rail.scrollBy({ left: dir * rail.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <>
      {head && (
        <div className="section-head">
          <div className="section-head-title">{head}</div>
          <div className="section-head-aside">
            <div className="rail-nav">
              <IconButton variant="bordered" icon="arrow-left" label="Previous" onClick={() => scroll(-1)} />
              <IconButton variant="bordered" icon="arrow-right" label="Next" onClick={() => scroll(1)} />
            </div>
          </div>
        </div>
      )}
      <div
        ref={railRef}
        className="rail"
        style={{ '--per': perView } as CSSProperties}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        {products
          ? products.map((p) => <ProductCard key={p.id} product={p} compact={compact} />)
          : Array.from({ length: perView }, (_, i) => <Skeleton key={i} ratio="4x5" />)}
      </div>
    </>
  );
};
