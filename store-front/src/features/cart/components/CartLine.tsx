import { Link } from '@tanstack/react-router';
import { Price, QuantityStepper, Select, StockNotice } from '@/components/ui';
import { useProduct } from '@/features/product';
import { useWishlist } from '@/features/wishlist';
import { cx, formatMoney, timesMoney } from '@/lib';
import { toast } from '@/stores';
import type { ICartLine, IProduct, IProductSummary } from '@/types';
import './CartLine.scss';

/** The card fields of a full product: what a guest's wishlist keeps. */
const toSummary = (p: IProduct): IProductSummary => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  department: p.department,
  category: p.category,
  price: p.price,
  compareAtPrice: p.compareAtPrice,
  badge: p.badge,
  colors: p.colors,
  image: p.image,
  hoverImage: p.hoverImage,
  rating: p.rating,
});

export interface ICartLineProps {
  line: ICartLine;
  onQuantityChange: (quantity: number) => void;
  onSizeChange: (variantId: string) => void;
  onRemove: () => void;
  /** A change to this line is on its way to the server. */
  busy?: boolean;
}

/**
 * The mockup's `.cart-line`: one line of the bag page, with size and quantity, "Move to wishlist"
 * and "Remove". The product is fetched for its other sizes (cached, and shared with its page).
 */
export const CartLine = ({ line, onQuantityChange, onSizeChange, onRemove, busy }: ICartLineProps) => {
  const { data: product } = useProduct(line.productSlug);
  const { has, toggle } = useWishlist();
  const link = { to: '/products/$slug', params: { slug: line.productSlug } } as const;
  const soldOut = line.notice === 'sold_out';

  const colorId = product?.variants.find((v) => v.id === line.variantId)?.colorId;
  const sizes = product
    ? product.options.sizes.map((size) => {
        const v = product.variants.find((x) => x.colorId === colorId && x.size === size);
        return { size, variant: v, available: !!v && (v.stock > 0 || v.id === line.variantId) };
      })
    : [];

  const moveToWishlist = () => {
    if (!product) return;
    if (!has(product.slug)) toggle(toSummary(product));
    onRemove();
    toast(`Moved ${line.name} to your wishlist`, { action: { label: 'View wishlist', href: '/wishlist' } });
  };

  return (
    <article className={cx('cart-line', soldOut && 'is-soldout')}>
      <Link className="media ratio-4x5" {...link} tabIndex={-1} aria-hidden="true">
        {line.image && <img src={line.image.url} alt="" loading="lazy" />}
      </Link>

      <div className="cart-line-info">
        <Link className="cart-line-name" {...link}>
          {line.name}
        </Link>
        <p className="small muted cart-line-options">
          {line.colorName} ·{' '}
          {sizes.length > 1 ? (
            <label>
              Size{' '}
              <Select
                bare
                className="cart-line-size"
                value={line.variantId}
                disabled={busy}
                aria-label={`Size of ${line.name}`}
                onChange={(e) => onSizeChange(e.target.value)}
              >
                {sizes.map(({ size, variant, available }) =>
                  variant ? (
                    <option key={size} value={variant.id} disabled={!available}>
                      {size}
                      {available ? '' : ' — sold out'}
                    </option>
                  ) : null,
                )}
              </Select>
            </label>
          ) : (
            <>Size {line.size}</>
          )}
        </p>
        <p className="small muted">
          {formatMoney(line.unitPrice)} each
          {line.compareAtPrice && (
            <>
              {' '}
              <s className="subtle">{formatMoney(line.compareAtPrice)}</s>
            </>
          )}
        </p>
        {soldOut ? (
          <p className="cart-line-notice danger small">Sold out — remove it to check out</p>
        ) : line.notice === 'price_changed' ? (
          <p className="cart-line-notice small">The price has changed since you added this</p>
        ) : line.notice === 'low_stock' ? (
          <StockNotice level="low" className="small">
            Only {line.maxQuantity} left
          </StockNotice>
        ) : (
          <StockNotice className="small">In stock — ships in 1–2 days</StockNotice>
        )}
        <div className="cart-line-actions">
          <button type="button" className="link small" onClick={moveToWishlist} disabled={!product || busy}>
            Move to wishlist<span className="visually-hidden">: {line.name}</span>
          </button>
          <button type="button" className="link small" onClick={onRemove} disabled={busy}>
            Remove<span className="visually-hidden"> {line.name}</span>
          </button>
        </div>
      </div>

      <QuantityStepper
        size="sm"
        value={line.quantity}
        max={Math.max(line.maxQuantity, line.quantity)}
        onChange={onQuantityChange}
        disabled={busy || soldOut}
        label={`Quantity of ${line.name}`}
      />
      <Price
        className="cart-line-total"
        value={line.lineTotal}
        compareAt={line.compareAtPrice && timesMoney(line.compareAtPrice, line.quantity)}
      />
    </article>
  );
};
