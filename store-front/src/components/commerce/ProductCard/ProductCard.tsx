import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Badge, Button, Price, Swatch } from '@/components/ui';
import { useAddToCart } from '@/features/cart';
import { useCategoryLabel } from '@/features/catalog';
import { useProduct } from '@/features/product';
import { cx } from '@/lib';
import type { IProductSummary } from '@/types';
import { WishlistButton } from '../WishlistButton';
import { productBadge } from './productBadge';
import './ProductCard.scss';

/**
 * The size buttons that appear on hover. The card only knows its colours, so the full product
 * (variants and stock) is fetched when the pointer or focus first reaches the card.
 */
const QuickAdd = ({ product, active }: { product: IProductSummary; active: boolean }) => {
  const add = useAddToCart();
  const { data: detail } = useProduct(product.slug, { enabled: active });

  if (product.badge === 'sold_out') {
    return (
      <div className="product-card-quick">
        <Button variant="secondary" size="sm" block href={`/products/${product.slug}`}>
          Notify me when back
        </Button>
      </div>
    );
  }

  // The first colour with anything in stock; its sizes, struck through where sold out
  const colorId = detail?.options.colors.find((c) =>
    detail.variants.some((v) => v.colorId === c.id && v.stock > 0),
  )?.id;
  const variantFor = (size: string) => detail?.variants.find((v) => v.colorId === colorId && v.size === size);
  const sizes = detail?.options.sizes ?? [];

  if (sizes.length === 1) {
    const variant = variantFor(sizes[0]);
    return (
      <div className="product-card-quick">
        <Button
          size="sm"
          block
          icon="plus"
          loading={add.isPending}
          disabled={!variant}
          onClick={() => variant && add.mutate({ variantId: variant.id })}
        >
          Add to bag
        </Button>
      </div>
    );
  }

  return (
    <div className="product-card-quick">
      <div className="product-card-quick-head">
        <span className="label">Quick add</span>
        <span className="small">Select size</span>
      </div>
      <div className="size-list" aria-busy={!detail}>
        {detail
          ? sizes.map((size) => {
              const variant = variantFor(size);
              const soldOut = !variant || variant.stock === 0;
              return (
                <button
                  key={size}
                  type="button"
                  className={cx('size', soldOut && 'is-unavailable')}
                  disabled={soldOut || add.isPending}
                  aria-label={soldOut ? `${size}, sold out` : `Add size ${size} to bag`}
                  onClick={() => variant && add.mutate({ variantId: variant.id })}
                >
                  {size}
                </button>
              );
            })
          : ['', '', '', ''].map((_, i) => <span key={i} className="size skeleton" aria-hidden="true" />)}
      </div>
    </div>
  );
};

export interface IProductCardProps {
  product: IProductSummary;
  /** Smaller text and no quick add: rails, search results. */
  compact?: boolean;
  /** The first row of a page: load the image at once. */
  priority?: boolean;
}

/** The mockup's `.product-card`: image with hover image, badge, heart, quick add; name, price, category and colours. */
export const ProductCard = ({ product, compact, priority }: IProductCardProps) => {
  const [active, setActive] = useState(false);
  const labelFor = useCategoryLabel();
  const badge = productBadge(product);
  const link = {
    to: '/products/$slug',
    params: { slug: product.slug },
  } as const;
  const activate = () => setActive(true);

  return (
    <article
      className={cx('product-card', compact && 'compact', product.badge === 'sold_out' && 'is-soldout')}
      onPointerEnter={activate}
      onFocus={activate}
    >
      <div className="product-card-media media ratio-4x5">
        <Link className="product-card-link" {...link} tabIndex={-1} aria-hidden="true">
          {product.image && (
            <img
              className="product-card-img"
              src={product.image.url}
              alt=""
              width={product.image.width}
              height={product.image.height}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
            />
          )}
          {product.hoverImage && (
            <img
              className="product-card-img hover"
              src={product.hoverImage.url}
              alt=""
              width={product.hoverImage.width}
              height={product.hoverImage.height}
              loading="lazy"
              decoding="async"
            />
          )}
        </Link>
        {badge && (
          <div className="product-card-badges">
            <Badge tone={badge.tone}>{badge.text}</Badge>
          </div>
        )}
        <WishlistButton className="product-card-wish" product={product} />
        {!compact && <QuickAdd product={product} active={active} />}
      </div>

      <div className="product-card-body">
        <h3 className="product-card-name">
          <Link {...link}>{product.name}</Link>
        </h3>
        <Price value={product.price} compareAt={product.compareAtPrice} />
        <p className="product-card-meta">
          {labelFor(product.category, product.department)}
          {product.colors.length > 1 && ` · ${product.colors.length} colours`}
        </p>
        <div className="product-card-swatches swatch-list sm" aria-hidden="true">
          {product.colors.slice(0, 4).map((c) => (
            <Swatch key={c.id} hex={c.hex} size="sm" />
          ))}
        </div>
      </div>
    </article>
  );
};
