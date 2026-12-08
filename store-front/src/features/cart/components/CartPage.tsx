import { PageHead } from '@/components/layout';
import { ProductRail, PromoCode, ShippingMeter, Totals } from '@/components/commerce';
import { Button, LinkArrow, Panel, Skeleton } from '@/components/ui';
import { useProducts } from '@/features/catalog';
import { usePageTitle, useStoreConfig } from '@/features/content';
import { toApiError } from '@/lib';
import { toast } from '@/stores';
import { useCart } from '../cart.query';
import { CartLine } from './CartLine';
import { EmptyBag } from './EmptyBag';
import { GiftAndNote } from './GiftAndNote';
import { Reassurance } from './Reassurance';
import './CartPage.scss';

/** "Goes well with what's in your bag": bestsellers not already in it. */
const Recommendations = ({ exclude }: { exclude: string[] }) => {
  const { data } = useProducts({ collection: 'best', limit: 12 });
  const products = data?.filter((p) => !exclude.includes(p.slug) && p.badge !== 'sold_out').slice(0, 8);
  if (products && products.length === 0) return null;

  return (
    <section className="section rule mt-16" aria-labelledby="also-title">
      <div className="container">
        <ProductRail
          products={products}
          perView={5}
          compact
          label="Recommended products"
          head={
            <>
              <span className="eyebrow">Before you go</span>
              <h2 className="h2" id="also-title">
                {exclude.length ? (
                  <>
                    Goes well with what’s in your <em>bag</em>
                  </>
                ) : (
                  <>
                    Our <em>bestsellers</em>
                  </>
                )}
              </h2>
            </>
          }
        />
      </div>
    </section>
  );
};

const CartSkeleton = () => (
  <div className="cart" aria-busy="true">
    <div className="stack">
      <Skeleton height={56} />
      <Skeleton height={150} />
      <Skeleton height={150} />
    </div>
    <Skeleton height={360} />
  </div>
);

/** /cart: every line with size and quantity, notes, the promo code and the server's totals. */
export const CartPage = () => {
  usePageTitle('Your bag');
  const { cart, query, update, remove } = useCart();
  const { data: config } = useStoreConfig();

  const lines = cart?.lines ?? [];
  const count = cart?.totals.itemCount ?? 0;
  const blocked = lines.some((l) => l.notice === 'sold_out');
  const onError = (e: unknown) => toast(toApiError(e).message);
  const busyLine = update.isPending ? update.variables?.lineId : undefined;

  return (
    <>
      <div className="container">
        <PageHead
          title="Your bag"
          count={count || undefined}
          crumbs={[{ label: 'Home', href: '/' }, { label: 'Bag' }]}
          aside={
            <LinkArrow direction="left" href="/shop">
              Continue shopping
            </LinkArrow>
          }
        />

        {query.isPending ? (
          <CartSkeleton />
        ) : !cart || lines.length === 0 ? (
          query.isError ? (
            <Panel tone="sunken" className="cart-error">
              <p>We couldn’t load your bag.</p>
              <Button variant="secondary" onClick={() => void query.refetch()}>
                Try again
              </Button>
            </Panel>
          ) : (
            <EmptyBag />
          )
        ) : (
          <div className="cart">
            <section className="cart-main" aria-label="Items in your bag">
              {config && (
                <ShippingMeter
                  className="cart-meter"
                  remaining={cart.totals.freeShippingRemaining}
                  threshold={config.freeShippingThreshold}
                />
              )}
              <div className="cart-cols label muted" aria-hidden="true">
                <span>Product</span>
                <span>Quantity</span>
                <span>Total</span>
              </div>
              {lines.map((line) => (
                <CartLine
                  key={line.id}
                  line={line}
                  busy={busyLine === line.id}
                  onQuantityChange={(quantity) => update.mutate({ lineId: line.id, quantity }, { onError })}
                  onSizeChange={(variantId) => update.mutate({ lineId: line.id, variantId }, { onError })}
                  onRemove={() => remove.mutate(line.id, { onError })}
                />
              ))}
              <GiftAndNote cart={cart} />
            </section>

            <aside className="cart-aside" aria-label="Order summary">
              <Panel className="cart-summary">
                <h2 className="h3">Order summary</h2>
                <PromoCode />
                <Totals totals={cart.totals} promoCode={cart.promoCode} />
                <p className="small muted">Express delivery is chosen at checkout.</p>
                {blocked ? (
                  <>
                    <Button size="lg" block icon="lock" disabled>
                      Secure checkout
                    </Button>
                    <p className="small cart-blocked" role="alert">
                      Remove the sold-out items to check out.
                    </p>
                  </>
                ) : (
                  <Button size="lg" block icon="lock" href="/checkout">
                    Secure checkout
                  </Button>
                )}
              </Panel>
              <Reassurance />
            </aside>
          </div>
        )}
      </div>

      {!query.isPending && <Recommendations exclude={lines.map((l) => l.productSlug)} />}
    </>
  );
};
