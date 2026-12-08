import { PageHead } from '@/components/layout';
import { ProductCard, ProductGrid, ProductGridSkeleton } from '@/components/commerce';
import { Button, EmptyState, HrefLink, IconButton } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import { useAddToCart } from '@/features/cart';
import { useProducts } from '@/features/catalog';
import { usePageTitle } from '@/features/content';
import { useProduct } from '@/features/product';
import { toast } from '@/stores';
import type { IProductSummary } from '@/types';
import { useWishlist } from '../wishlist.query';
import './WishlistPage.scss';

/** A saved card with "Add to bag" in the first size in stock, or "Notify me" when it's sold out, and Remove. */
const WishCard = ({ product, onRemove }: { product: IProductSummary; onRemove: () => void }) => {
  const add = useAddToCart();
  const soldOutCard = product.badge === 'sold_out';
  const { data: detail } = useProduct(product.slug, { enabled: !soldOutCard });

  const variant = detail?.options.colors
    .map((c) => detail.variants.find((v) => v.colorId === c.id && v.stock > 0))
    .find(Boolean);
  const soldOut = soldOutCard || (!!detail && !variant);
  const manySizes = (detail?.options.sizes.length ?? 0) > 1;

  return (
    <div className="wish-card">
      <ProductCard product={product} compact />
      <div className="wish-card-actions">
        {soldOut ? (
          <Button variant="secondary" size="sm" href={`/products/${product.slug}`}>
            Notify me
          </Button>
        ) : (
          <Button
            size="sm"
            loading={add.isPending}
            disabled={!variant}
            onClick={() => variant && add.mutate({ variantId: variant.id })}
          >
            Add to bag{variant && manySizes ? ` · ${variant.size}` : ''}
          </Button>
        )}
        <IconButton
          variant="bordered"
          size="sm"
          icon="close"
          label={`Remove ${product.name} from wishlist`}
          onClick={onRemove}
        />
      </div>
    </div>
  );
};

/** "You might also like": bestsellers that aren't saved yet. */
const Recommendations = ({ exclude }: { exclude: string[] }) => {
  const { data } = useProducts({ collection: 'best', limit: 12 });
  const products = data?.filter((p) => !exclude.includes(p.slug)).slice(0, 4);
  if (products && products.length === 0) return null;

  return (
    <section className="section rule" aria-labelledby="rec-title">
      <div className="container">
        <div className="section-head">
          <div className="section-head-title">
            <span className="eyebrow">{exclude.length ? 'Based on what you’ve saved' : 'Start here'}</span>
            <h2 className="h2" id="rec-title">
              You might also <em>like</em>
            </h2>
          </div>
        </div>
        {products ? (
          <ProductGrid columns={4}>
            {products.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </ProductGrid>
        ) : (
          <ProductGridSkeleton count={4} columns={4} />
        )}
      </div>
    </section>
  );
};

/** /wishlist: the device's list for a guest, the account's once signed in. */
export const WishlistPage = () => {
  usePageTitle('Wishlist');
  const { isSignedIn } = useCustomer();
  const { items, save, unsave, isLoading } = useWishlist();

  const remove = (product: IProductSummary) => {
    unsave(product);
    toast(`Removed ${product.name}`, { action: { label: 'Undo', onClick: () => save(product) } });
  };

  const crumbs = isSignedIn
    ? [{ label: 'Home', href: '/' }, { label: 'Account', href: '/account' }, { label: 'Wishlist' }]
    : [{ label: 'Home', href: '/' }, { label: 'Wishlist' }];

  return (
    <>
      <div className="container">
        <PageHead
          title="Wishlist"
          count={items.length || undefined}
          crumbs={crumbs}
          aside={
            !isSignedIn && (
              <p className="page-head-desc small">
                Saved on this device.{' '}
                <HrefLink className="link" href={`/login?redirect=${encodeURIComponent('/wishlist')}`}>
                  Sign in
                </HrefLink>{' '}
                to keep it everywhere.
              </p>
            )
          }
        />

        <div className="wish-body">
          {isLoading ? (
            <ProductGridSkeleton count={4} columns={4} />
          ) : items.length ? (
            <ProductGrid columns={4}>
              {items.map((p) => (
                <WishCard key={p.slug} product={p} onRemove={() => remove(p)} />
              ))}
            </ProductGrid>
          ) : (
            <EmptyState
              icon="heart"
              title="Nothing saved yet"
              action={
                <Button size="lg" href="/shop">
                  Start browsing
                </Button>
              }
            >
              Tap the heart on anything you like and it’ll wait for you here.
            </EmptyState>
          )}
        </div>
      </div>

      <Recommendations exclude={items.map((p) => p.slug)} />
    </>
  );
};
