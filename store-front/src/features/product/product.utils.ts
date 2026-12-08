import type { IImage, IProduct, IVariant } from '@/types';

/** The images for a colour: those tagged with it, or all of them when none are tagged. */
export const imagesFor = (product: IProduct, colorId: string | undefined): IImage[] => {
  const tagged = product.images.filter((img) => img.colorId && img.colorId === colorId);
  if (tagged.length) return tagged;
  const untagged = product.images.filter((img) => !img.colorId);
  return untagged.length ? untagged : product.images;
};

export const variantFor = (product: IProduct, colorId: string | undefined, size: string | undefined): IVariant | undefined =>
  colorId && size ? product.variants.find((v) => v.colorId === colorId && v.size === size) : undefined;

/** True when nothing in any colour or size is in stock. */
export const isSoldOut = (product: IProduct) => product.variants.every((v) => v.stock <= 0);

/** The colour shown first: the one in the URL, else the first with stock, else the first. */
export const initialColor = (product: IProduct, slug: string | undefined) => {
  const colors = product.options.colors;
  return (
    colors.find((c) => c.slug === slug) ??
    colors.find((c) => product.variants.some((v) => v.colorId === c.id && v.stock > 0)) ??
    colors[0]
  );
};

const FIT_WORDS = ['Runs small', 'Runs slightly small', 'True to size', 'Runs slightly large', 'Runs large'];

/** -2 … 2 → the words for it. */
export const fitLabel = (scale: number) => FIT_WORDS[Math.max(0, Math.min(4, Math.round(scale) + 2))];

/** Swaps the Unsplash crop size in an image URL, for thumbnails and the zoom. */
export const resized = (url: string, w: number, h: number) =>
  url.replace(/([?&])w=\d+/, `$1w=${w}`).replace(/([?&])h=\d+/, `$1h=${h}`);
