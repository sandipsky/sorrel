import type { FormEvent, Ref } from 'react';
import { Button, Icon, Price, QuantityStepper, Rating, SizeGroup, StockNotice, SwatchGroup } from '@/components/ui';
import { WishlistButton } from '@/components/commerce';
import { categoryLabel, useCategories } from '@/features/catalog';
import { useStoreConfig } from '@/features/content';
import { formatMoney, timesMoney } from '@/lib';
import type { IColor, IProduct, IVariant } from '@/types';
import { NotifyMeForm } from './NotifyMeForm';
import { ProductDetails } from './ProductDetails';
import './BuyBox.scss';

export interface IBuySelection {
  color: IColor | undefined;
  size: string | undefined;
  quantity: number;
  /** The colour and size together; undefined until a size is chosen. */
  variant: IVariant | undefined;
}

export interface IBuyBoxProps {
  product: IProduct;
  selection: IBuySelection;
  onColorChange: (color: IColor) => void;
  onSizeChange: (size: string) => void;
  onQuantityChange: (quantity: number) => void;
  /** "Please choose a size first." after Add to bag without one. */
  sizeError: boolean;
  onAdd: () => void;
  adding: boolean;
  soldOut: boolean;
  onOpenSizeGuide?: () => void;
  /** The add-to-bag row: the sticky bar appears once it scrolls away. */
  buyRef?: Ref<HTMLDivElement>;
}

/** The mockup's `.pdp-info`: name, price, colour and size, add to bag, perks and the details accordions. */
export const BuyBox = ({
  product,
  selection,
  onColorChange,
  onSizeChange,
  onQuantityChange,
  sizeError,
  onAdd,
  adding,
  soldOut,
  onOpenSizeGuide,
  buyRef,
}: IBuyBoxProps) => {
  const { data: config } = useStoreConfig();
  const { data: categories } = useCategories();
  const { color, size, quantity, variant } = selection;
  const lowStockAt = config?.lowStockAt ?? 3;
  const maxPerLine = config?.maxPerLine ?? 10;
  const fullCategory = categories?.find((c) => c.slug === product.category.slug);
  const category = fullCategory ? categoryLabel(fullCategory, product.department) : product.category.name;

  const stockIn = (colorId: string | undefined, s: string) =>
    product.variants.find((v) => v.colorId === colorId && v.size === s)?.stock ?? 0;
  const sizeOptions = product.options.sizes.map((s) => ({ value: s, unavailable: stockIn(color?.id, s) <= 0 }));
  const colorOptions = product.options.colors.map((c) => ({ value: c.slug, label: c.name, hex: c.hex }));

  const price = variant?.price ?? product.price;
  const compareAt = variant ? variant.compareAtPrice : product.compareAtPrice;
  const variantSoldOut = !!variant && variant.stock <= 0;
  const oneSize = product.options.sizes.length === 1;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    onAdd();
  };

  return (
    <section className="pdp-info" aria-label="Product details">
      <div className="pdp-meta">
        <span className="label muted">{category}</span>
        {product.rating.count > 0 && (
          <Rating value={product.rating.average} count={product.rating.count} href="#reviews" />
        )}
      </div>

      <h1 className="h1 pdp-title">{product.name}</h1>
      <p className="pdp-price">
        <Price value={price} compareAt={compareAt} />
      </p>
      {product.description && <p className="pdp-desc">{product.description}</p>}

      <form className="pdp-form" onSubmit={onSubmit} noValidate>
        {colorOptions.length > 0 && (
          <SwatchGroup
            className="pdp-option"
            name="color"
            options={colorOptions}
            value={color?.slug}
            onChange={(slug) => {
              const next = product.options.colors.find((c) => c.slug === slug);
              if (next) onColorChange(next);
            }}
            legend={
              <span>
                <span className="label">Colour</span> {color?.name}
              </span>
            }
          />
        )}

        {!oneSize && (
          <SizeGroup
            className="pdp-option"
            name="size"
            options={sizeOptions}
            value={size}
            onChange={onSizeChange}
            allowUnavailable
            legend={
              <>
                <span>
                  <span className="label">Size</span>{' '}
                  {size ? (
                    <span>
                      {size}
                      {variantSoldOut && <span className="muted"> — sold out</span>}
                    </span>
                  ) : (
                    <span className="muted">Select a size</span>
                  )}
                </span>
                {onOpenSizeGuide && (
                  <button type="button" className="pdp-guide" onClick={onOpenSizeGuide}>
                    <Icon name="ruler" size="sm" /> Size guide
                  </button>
                )}
              </>
            }
          />
        )}
        {sizeError && !size && (
          <p className="field-error pdp-size-error" role="alert">
            <Icon name="alert" /> Please choose a size first.
          </p>
        )}
        {(product.details.fit || product.details.modelNote) && (
          <p className="pdp-fit">
            <Icon name="info" size="sm" />
            <span>
              {product.details.fit}
              {product.details.modelNote && ` ${product.details.modelNote}.`}
            </span>
          </p>
        )}

        {variant && !variantSoldOut && variant.stock <= lowStockAt && (
          <StockNotice level="low" className="pdp-stock">
            Only {variant.stock} left in this size
          </StockNotice>
        )}

        {variant && variantSoldOut ? (
          <NotifyMeForm
            key={variant.id}
            slug={product.slug}
            variantId={variant.id}
            description={`${color?.name ?? product.name}, ${variant.size}`}
          />
        ) : (
          <div className="pdp-buy" ref={buyRef}>
            <QuantityStepper
              value={quantity}
              max={Math.max(1, Math.min(variant?.stock ?? maxPerLine, maxPerLine))}
              onChange={onQuantityChange}
              disabled={soldOut}
            />
            <Button type="submit" size="lg" className="pdp-add" loading={adding} disabled={soldOut}>
              {soldOut ? 'Sold out' : `Add to bag · ${formatMoney(timesMoney(price, quantity))}`}
            </Button>
            <WishlistButton product={product} variant="bordered" className="pdp-wish" />
          </div>
        )}
        {soldOut && !variant && (
          <p className="small muted mt-3">Every size is sold out. Choose one to hear when it’s back.</p>
        )}
      </form>

      <ul className="pdp-perks">
        <li>
          <Icon name="truck" />
          <span>
            <strong>Free standard shipping over {config ? formatMoney(config.freeShippingThreshold) : '$150'}</strong>
            <br />
            <span className="muted">Ships in 1–2 business days. Express available at checkout.</span>
          </span>
        </li>
        <li>
          <Icon name="returns" />
          <span>
            <strong>Free 30-day returns</strong>
            <br />
            <span className="muted">Prepaid label in the box. Exchanges ship before we receive your return.</span>
          </span>
        </li>
        <li>
          <Icon name="scissors" />
          <span>
            <strong>Free repairs for life</strong>
            <br />
            <span className="muted">Send it back whenever it needs mending.</span>
          </span>
        </li>
      </ul>

      <ProductDetails product={product} />
    </section>
  );
};
