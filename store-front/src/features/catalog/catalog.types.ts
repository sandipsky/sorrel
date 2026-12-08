import type { ICursorPage, IProductSummary } from '@/types';

export type IListingSort = 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'rating';

/** The fixed part of a listing: what the URL's path (or the navigation's query string) chose. */
export interface IListingFilters {
  department?: 'women' | 'men';
  category?: string[];
  sale?: boolean;
  collection?: 'new' | 'best';
  q?: string;
}

/** Everything GET /products takes, apart from paging. */
export interface IListingParams extends IListingFilters {
  size?: string[];
  color?: string[];
  priceMin?: number;
  priceMax?: number;
  inStock?: boolean;
  sort?: IListingSort;
}

export interface IFacetOption {
  value: string;
  label: string;
  count: number;
  /** Colour facets only. */
  hex?: string;
}

export interface IFacet {
  key: 'department' | 'category' | 'size' | 'color' | 'price';
  options: IFacetOption[];
}

/** GET /products. Facet counts ignore the facet's own filter, so picked options don't vanish. */
export interface IListingResponse extends ICursorPage<IProductSummary> {
  facets: IFacet[];
}

export interface ICategory {
  id: string;
  slug: string;
  name: string;
  /** The men's department's name for it, when different: "Shirts" for "Shirts & Blouses". */
  labelMen: string | null;
  departments: ('women' | 'men')[];
}

export interface ISuggestions {
  products: IProductSummary[];
  categories: { slug: string; name: string }[];
}
