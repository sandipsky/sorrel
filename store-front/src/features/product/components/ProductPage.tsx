import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Breadcrumb, Button, EmptyState, Skeleton, type IBreadcrumbItem } from '@/components/ui';
import { useAddToCart } from '@/features/cart';
import { categoryLabel, useCategories } from '@/features/catalog';
import { NotFound, usePageTitle } from '@/features/content';
import { statusOf } from '@/lib';
import type { IColor, IProduct } from '@/types';
import { useProduct } from '../product.query';
import { imagesFor, initialColor, isSoldOut, variantFor } from '../product.utils';
import { BuyBox } from './BuyBox';
import { CompleteTheLook } from './CompleteTheLook';
import { Gallery } from './Gallery';
import { RelatedProducts } from './RelatedProducts';
import { Reviews } from './Reviews';
import { SizeGuideModal } from './SizeGuideModal';
import { StickyBuyBar } from './StickyBuyBar';
import './ProductPage.scss';

export interface IProductPageProps {
  slug: string;
  /** ?color= — a colour slug. */
  color?: string;
}

const DEPARTMENTS = { women: 'Women', men: 'Men' } as const;

const ProductSkeleton = () => (
  <div className="container" aria-busy="true">
    <Skeleton width={240} className="pdp-crumb" />
    <div className="pdp">
      <Skeleton ratio="4x5" />
      <div className="pdp-info stack">
        <Skeleton width="30%" />
        <Skeleton height="2.5em" width="80%" />
        <Skeleton width="20%" />
        <Skeleton height={160} />
        <Skeleton height={56} />
      </div>
    </div>
  </div>
);

/** The page itself, once the product has loaded. Keyed by slug in the route, so state starts fresh per product. */
const ProductView = ({ product, colorSlug }: { product: IProduct; colorSlug?: string }) => {
  usePageTitle(product.name);
  const navigate = useNavigate({ from: '/products/$slug' });
  const { data: categories } = useCategories();
  const addToCart = useAddToCart();
  const sizes = product.options.sizes;

  const color = initialColor(product, colorSlug);
  const [size, setSize] = useState<string | undefined>(sizes.length === 1 ? sizes[0] : undefined);
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [buyRow, setBuyRow] = useState<HTMLDivElement | null>(null);
  const [barVisible, setBarVisible] = useState(false);
  const formAnchor = useRef<HTMLDivElement>(null);

  const variant = variantFor(product, color?.id, size);
  const soldOut = isSoldOut(product);
  const selection = { color, size, quantity, variant };

  // The sticky bar shows once the add-to-bag row has scrolled up out of view
  useEffect(() => {
    if (!buyRow) return;
    const observer = new IntersectionObserver(([entry]) =>
      setBarVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(buyRow);
    return () => observer.disconnect();
  }, [buyRow]);

  const onColorChange = (next: IColor) =>
    void navigate({ search: (prev) => ({ ...prev, color: next.slug }), replace: true, resetScroll: false });

  const onSizeChange = (next: string) => {
    setSize(next);
    setSizeError(false);
    const stock = variantFor(product, color?.id, next)?.stock ?? 0;
    if (stock > 0 && quantity > stock) setQuantity(stock);
  };

  const onAdd = () => {
    if (soldOut) return;
    if (!variant) {
      setSizeError(true);
      formAnchor.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (variant.stock <= 0) return;
    addToCart.mutate({ variantId: variant.id, quantity });
  };

  const department = product.department === 'unisex' ? null : product.department;
  const fullCategory = categories?.find((c) => c.slug === product.category.slug);
  const crumbs: IBreadcrumbItem[] = [
    { label: 'Home', href: '/' },
    department ? { label: DEPARTMENTS[department], href: `/shop/${department}` } : { label: 'Shop', href: '/shop' },
    {
      label: fullCategory ? categoryLabel(fullCategory, product.department) : product.category.name,
      href: department
        ? `/shop/${department}/${product.category.slug}`
        : `/shop?category=${encodeURIComponent(product.category.slug)}`,
    },
    { label: product.name },
  ];

  return (
    <>
      <meta name="description" content={product.seo.description || product.description} />

      <div className="container">
        <Breadcrumb items={crumbs} className="pdp-crumb" />
        <div className="pdp">
          <Gallery key={color?.id} product={product} images={imagesFor(product, color?.id)} colorName={color?.name} />
          <div ref={formAnchor}>
            <BuyBox
              product={product}
              selection={selection}
              onColorChange={onColorChange}
              onSizeChange={onSizeChange}
              onQuantityChange={setQuantity}
              sizeError={sizeError}
              onAdd={onAdd}
              adding={addToCart.isPending}
              soldOut={soldOut}
              onOpenSizeGuide={product.sizeGuideId ? () => setGuideOpen(true) : undefined}
              buyRef={setBuyRow}
            />
          </div>
        </div>
      </div>

      <CompleteTheLook product={product} />
      <Reviews product={product} />
      <RelatedProducts slug={product.slug} />

      {!soldOut && (
        <StickyBuyBar
          product={product}
          selection={selection}
          visible={barVisible && !!buyRow}
          onSizeChange={onSizeChange}
          onAdd={onAdd}
          adding={addToCart.isPending}
        />
      )}
      {product.sizeGuideId && <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} product={product} />}
    </>
  );
};

/** /products/$slug: gallery and buy box, then complete the look, reviews and related products. */
export const ProductPage = ({ slug, color }: IProductPageProps) => {
  const { data: product, isPending, error, refetch } = useProduct(slug);

  if (isPending) return <ProductSkeleton />;
  if (!product) {
    if (statusOf(error) === 404) return <NotFound />;
    return (
      <div className="container section">
        <EmptyState
          icon="alert"
          title="We couldn’t load this product"
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        >
          Check your connection and try again.
        </EmptyState>
      </div>
    );
  }
  return <ProductView product={product} colorSlug={color} />;
};
