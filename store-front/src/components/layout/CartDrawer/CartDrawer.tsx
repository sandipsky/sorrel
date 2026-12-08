import { Link } from '@tanstack/react-router';
import { LineItem, ShippingMeter } from '@/components/commerce';
import { Button, Drawer, EmptyState, LinkArrow, Skeleton } from '@/components/ui';
import { useAddToCart, useCart } from '@/features/cart';
import { useProducts } from '@/features/catalog';
import { useStoreConfig } from '@/features/content';
import { useProduct } from '@/features/product';
import { formatMoney, toApiError } from '@/lib';
import { toast } from '@/stores';
import type { IProductSummary } from '@/types';
import './CartDrawer.scss';

export interface ICartDrawerProps {
  open: boolean;
  onClose: () => void;
}

/** "Pairs well with": one bestseller that isn't in the bag yet, added in its first size in stock. */
const Upsell = ({ product, onClose }: { product: IProductSummary; onClose: () => void }) => {
  const { data: details } = useProduct(product.slug);
  const addToCart = useAddToCart();
  const variant = details?.variants.find((v) => v.stock > 0);

  return (
    <div className="cart-upsell">
      <h3 className="label">Pairs well with</h3>
      <div className="cart-upsell-item">
        <Link
          className="media ratio-4x5"
          to="/products/$slug"
          params={{ slug: product.slug }}
          onClick={onClose}
          tabIndex={-1}
        >
          {product.image && <img src={product.image.url} alt="" loading="lazy" />}
        </Link>
        <div>
          <Link className="line-item-name" to="/products/$slug" params={{ slug: product.slug }} onClick={onClose}>
            {product.name}
          </Link>
          <p className="muted">{formatMoney(product.price)}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={!variant}
          loading={addToCart.isPending}
          onClick={() => variant && addToCart.mutate({ variantId: variant.id, quantity: 1 })}
        >
          Add<span className="visually-hidden"> {product.name}</span>
        </Button>
      </div>
    </div>
  );
};

/** The bag, from the right: its lines, the free-shipping meter, and the way to checkout. */
export const CartDrawer = ({ open, onClose }: ICartDrawerProps) => {
  const { cart, query, update, remove } = useCart();
  const { data: config } = useStoreConfig();
  const { data: bestsellers } = useProducts({ collection: 'best', limit: 6 });

  const lines = cart?.lines ?? [];
  const count = cart?.totals.itemCount ?? 0;
  const inBag = new Set(lines.map((l) => l.productSlug));
  const upsell = bestsellers?.find((p) => !inBag.has(p.slug) && p.badge !== 'sold_out');
  const blocked = lines.some((l) => l.notice === 'sold_out');

  const title = (
    <>
      Your bag
      {count > 0 && <sup className="num">{count}</sup>}
    </>
  );

  const onError = (e: unknown) => toast(toApiError(e).message);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      closeLabel="Close bag"
      className="cart-drawer"
      beforeBody={
        cart && lines.length > 0 && config ? (
          <ShippingMeter remaining={cart.totals.freeShippingRemaining} threshold={config.freeShippingThreshold} />
        ) : null
      }
      footer={
        cart && lines.length > 0 ? (
          <>
            <div className="cart-foot-total">
              <span>Subtotal</span>
              <span className="num">{formatMoney(cart.totals.subtotal)}</span>
            </div>
            <p className="cart-foot-note">Shipping and taxes calculated at checkout.</p>
            {blocked && <p className="cart-foot-note danger">Remove sold-out items to check out.</p>}
            {blocked ? (
              <Button size="lg" block icon="lock" disabled>
                Checkout · {formatMoney(cart.totals.subtotal)}
              </Button>
            ) : (
              <Button size="lg" block icon="lock" href="/checkout" onClick={onClose}>
                Checkout · {formatMoney(cart.totals.subtotal)}
              </Button>
            )}
            <div className="cart-foot-links">
              <LinkArrow href="/cart" onClick={onClose}>
                View bag
              </LinkArrow>
            </div>
          </>
        ) : null
      }
    >
      {query.isPending ? (
        <div className="cart-drawer-loading">
          <Skeleton ratio="4x5" />
          <Skeleton ratio="4x5" />
        </div>
      ) : lines.length === 0 ? (
        <EmptyState
          icon="bag"
          as="h3"
          title="Your bag is empty"
          action={
            <Button href="/shop?collection=new" onClick={onClose}>
              Shop new arrivals
            </Button>
          }
        >
          Nothing here yet. The new season has just arrived — have a look around.
        </EmptyState>
      ) : (
        <>
          <div>
            {lines.map((line) => (
              <LineItem
                key={line.id}
                line={line}
                busy={update.isPending && update.variables?.lineId === line.id}
                onQuantityChange={(quantity) => update.mutate({ lineId: line.id, quantity }, { onError })}
                onRemove={() => remove.mutate(line.id, { onError })}
              />
            ))}
          </div>
          {upsell && <Upsell product={upsell} onClose={onClose} />}
        </>
      )}
    </Drawer>
  );
};
