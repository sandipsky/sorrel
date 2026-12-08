import { useQuery } from '@tanstack/react-query';
import { ProductRail } from '@/components/commerce';
import { relatedQuery } from '../product.query';

/** "You may also like": GET /products/{slug}/related, as a rail. */
export const RelatedProducts = ({ slug }: { slug: string }) => {
  const { data, isError } = useQuery(relatedQuery(slug));
  if (isError || (data && data.length === 0)) return null;

  return (
    <section className="section rule" aria-labelledby="related-title">
      <div className="container">
        <ProductRail
          products={data}
          perView={4}
          label="Related products"
          head={
            <>
              <span className="eyebrow">More like this</span>
              <h2 className="h1" id="related-title">
                You may also <em>like</em>
              </h2>
            </>
          }
        />
      </div>
    </section>
  );
};
