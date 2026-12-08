import { ProductCard, ProductGrid } from '@/components/commerce';
import { LinkArrow } from '@/components/ui';
import { useProducts } from '@/features/catalog';
import type { IProduct } from '@/types';
import './CompleteTheLook.scss';

/** The mockup's `.pair`: three pieces from other categories in the same department, to wear with this one. */
export const CompleteTheLook = ({ product }: { product: IProduct }) => {
  const department = product.department === 'unisex' ? undefined : product.department;
  const { data } = useProducts({ department, collection: 'best', limit: 12 });
  const picks = (data ?? [])
    .filter((p) => p.slug !== product.slug && p.category.slug !== product.category.slug && p.badge !== 'sold_out')
    .slice(0, 3);

  if (picks.length < 2) return null;

  return (
    <section className="section rule" aria-labelledby="pair-title">
      <div className="container pair">
        <div className="pair-intro">
          <span className="eyebrow">Wear it with</span>
          <h2 className="h1" id="pair-title">
            Complete the <em>look</em>
          </h2>
          <p className="lead">Pieces our stylists reach for alongside this one. Each works on its own, too.</p>
          <LinkArrow href={department ? `/shop/${department}` : '/shop'}>See the full edit</LinkArrow>
        </div>
        <ProductGrid columns={3} className="pair-grid">
          {picks.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ProductGrid>
      </div>
    </section>
  );
};
