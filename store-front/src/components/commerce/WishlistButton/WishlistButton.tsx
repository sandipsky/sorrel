import { IconButton } from '@/components/ui';
import { useWishlist } from '@/features/wishlist';
import { toast } from '@/stores';
import type { IProductSummary } from '@/types';

export interface IWishlistButtonProps {
  /** The whole card, not just the slug: a guest's wishlist keeps a snapshot to show offline. */
  product: IProductSummary;
  variant?: 'plain' | 'bordered' | 'solid';
  size?: 'sm' | 'md';
  className?: string;
}

/** The heart: saves or unsaves a product, for guests and customers alike. A toggle (aria-pressed). */
export const WishlistButton = ({ product, variant, size, className }: IWishlistButtonProps) => {
  const { has, toggle } = useWishlist();
  const saved = has(product.slug);

  const onClick = () => {
    const nowSaved = toggle(product);
    if (nowSaved)
      toast(`Saved ${product.name}`, {
        action: { label: 'View wishlist', href: '/wishlist' },
      });
    else toast('Removed from wishlist');
  };

  return (
    <IconButton
      className={className}
      icon="heart"
      variant={variant}
      size={size}
      label={`Save ${product.name} to wishlist`}
      pressed={saved}
      onClick={onClick}
    />
  );
};
