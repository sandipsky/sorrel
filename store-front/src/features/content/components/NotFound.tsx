import { ProductCard, ProductGrid, ProductGridSkeleton } from '@/components/commerce';
import { Button, HrefLink, Icon } from '@/components/ui';
import { useProducts } from '@/features/catalog';
import { useUI } from '@/stores';
import { usePageTitle } from '../usePageTitle';
import './NotFound.scss';

const LINKS = [
  { label: 'New arrivals', href: '/shop?collection=new' },
  { label: 'Shop women', href: '/shop/women' },
  { label: 'Shop men', href: '/shop/men' },
  { label: 'Help & contact', href: '/help' },
];

/** The 404 page (mockup/404.html): a way back in, and something worth looking at. */
export const NotFound = () => {
  usePageTitle('Page not found');
  const openOverlay = useUI((s) => s.open);
  const { data: popular, isPending } = useProducts({ collection: 'best', limit: 4 });

  return (
    <>
      <section className="container lost">
        <p className="lost-code" aria-hidden="true">
          4<em>0</em>4
        </p>
        <div className="lost-body">
          <span className="eyebrow">Page not found</span>
          <h1 className="h1">
            This one’s come off the <em>hanger</em>
          </h1>
          <p className="lead">
            The page you’re after has moved, sold out or never existed. Nothing’s broken on your end.
          </p>
          <nav className="lost-links" aria-label="Helpful links">
            {LINKS.map((link) => (
              <HrefLink key={link.href} href={link.href}>
                {link.label} <Icon name="arrow-right" size="sm" />
              </HrefLink>
            ))}
          </nav>
          <div className="row wrap mt-4">
            <Button size="lg" href="/">
              Back to home
            </Button>
            <Button size="lg" variant="secondary" icon="search" aria-haspopup="dialog" onClick={() => openOverlay('search')}>
              Search the shop
            </Button>
          </div>
        </div>
      </section>

      <section className="section rule" aria-labelledby="lost-popular-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head-title">
              <span className="eyebrow">While you’re here</span>
              <h2 className="h2" id="lost-popular-title">
                Popular right <em>now</em>
              </h2>
            </div>
          </div>
          {isPending ? (
            <ProductGridSkeleton count={4} columns={4} />
          ) : (
            <ProductGrid columns={4}>
              {popular?.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </ProductGrid>
          )}
        </div>
      </section>
    </>
  );
};
