import type { IMoney } from './money.types';

export type IDepartment = 'women' | 'men' | 'unisex';

/** Worked out by the API from stock and price, in this order: sold out, low stock, sale, then the product's own. */
export type IProductBadge = 'new' | 'bestseller' | 'sale' | 'low_stock' | 'sold_out';

export interface IImage {
  url: string;
  alt: string;
  width: number;
  height: number;
  colorId?: string | null;
}

export interface IColor {
  id: string;
  slug: string;
  name: string;
  hex: string;
}

export interface ICategoryRef {
  id: string;
  slug: string;
  name: string;
}

export interface IRatingSummary {
  average: number;
  count: number;
}

/** A product card: only what a grid needs. */
export interface IProductSummary {
  id: string;
  slug: string;
  name: string;
  department: IDepartment;
  category: ICategoryRef;
  /** The cheapest variant's price. */
  price: IMoney;
  compareAtPrice: IMoney | null;
  badge: IProductBadge | null;
  colors: IColor[];
  image: IImage | null;
  hoverImage: IImage | null;
  rating: IRatingSummary;
}

export interface IVariant {
  id: string;
  sku: string;
  colorId: string;
  size: string;
  price: IMoney;
  compareAtPrice: IMoney | null;
  stock: number;
}

export interface IProductDetails {
  materials: string[];
  fit: string;
  /** -2 (runs small) … 0 (true to size) … 2 (runs large) */
  fitScale: number;
  care: string[];
  origin: string;
  styleNumber: string;
  modelNote: string | null;
}

/** A full product: GET /products/{slug}. */
export interface IProduct extends IProductSummary {
  description: string;
  options: { colors: IColor[]; sizes: string[] };
  variants: IVariant[];
  images: IImage[];
  details: IProductDetails;
  sizeGuideId: string | null;
  relatedSlugs: string[];
  seo: { title: string; description: string };
  publishedAt: string;
}
