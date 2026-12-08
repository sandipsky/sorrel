import { formatMoney } from '@/lib';
import type { IListingSearch } from './catalog.schemas';
import type { ICategory, IFacet, IListingParams, IListingSort } from './catalog.types';
import { categoryLabel } from './catalog.query';

export const DEPARTMENTS = { women: 'Women', men: 'Men' } as const;
export type IShopDepartment = keyof typeof DEPARTMENTS;

export const isDepartment = (value: string | undefined): value is IShopDepartment =>
  value === 'women' || value === 'men';

export const SORT_LABELS: Record<IListingSort, string> = {
  featured: 'Featured',
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  rating: 'Top rated',
};

export const COLLECTION_LABELS = { new: 'New arrivals', best: 'Best sellers' } as const;

/** What the path chose, as opposed to the filters: these stay when "Clear all" runs. */
export interface IListingFixed {
  department?: IShopDepartment;
  category?: string;
  sale?: boolean;
  /** Only on /search. */
  q?: string;
}

/** The request for GET /products: the path's choices plus the visitor's filters. `page` isn't part of it. */
export const listingParams = (fixed: IListingFixed, search: IListingSearch): IListingParams => ({
  department: fixed.department ?? search.department,
  category: fixed.category ? [fixed.category] : search.category,
  sale: fixed.sale || search.sale || undefined,
  collection: search.collection,
  q: fixed.q || undefined,
  size: search.size,
  color: search.color,
  priceMin: search.priceMin,
  priceMax: search.priceMax,
  inStock: search.inStock || undefined,
  sort: search.sort,
});

/** Drops empty values so the URL stays short: no `size=[]`, no `inStock=false`. */
export const tidySearch = <T extends Record<string, unknown>>(search: T): T =>
  Object.fromEntries(
    Object.entries(search).filter(
      ([, v]) => v !== undefined && v !== '' && v !== false && !(Array.isArray(v) && v.length === 0),
    ),
  ) as T;

/** Adds or removes one value of a multi-select filter. */
export const toggleValue = (list: string[] | undefined, value: string) =>
  list?.includes(value) ? list.filter((v) => v !== value) : [...(list ?? []), value];

/** "0-5000" ↔ { priceMin: 0, priceMax: 5000 }; "20000-" has no upper bound. Minor units, as the API uses. */
export const priceBand = (value: string) => {
  const [min, max] = value.split('-');
  return { priceMin: Number(min), priceMax: max ? Number(max) : undefined };
};

export const priceBandValue = (search: Pick<IListingSearch, 'priceMin' | 'priceMax'>) =>
  search.priceMin === undefined && search.priceMax === undefined
    ? undefined
    : `${search.priceMin ?? 0}-${search.priceMax ?? ''}`;

const usd = (amount: number) => formatMoney({ amount, currency: 'USD' });

export const priceLabel = (min: number | undefined, max: number | undefined) =>
  !min && max !== undefined ? `Under ${usd(max)}` : max === undefined ? `${usd(min ?? 0)} and over` : `${usd(min ?? 0)} – ${usd(max)}`;

export interface IListingHeading {
  title: string;
  crumbs: { label: string; href?: string }[];
}

/** The listing's h1 and breadcrumb: "Women’s knitwear", Home › Women › Knitwear. */
export const listingHeading = (
  fixed: IListingFixed,
  params: IListingParams,
  categories: ICategory[] | undefined,
): IListingHeading => {
  if (fixed.q !== undefined) {
    return {
      title: fixed.q ? `Results for “${fixed.q}”` : 'Search',
      crumbs: [{ label: 'Home', href: '/' }, { label: 'Search' }],
    };
  }
  const dept = isDepartment(params.department) ? params.department : undefined;
  const deptLabel = dept ? DEPARTMENTS[dept] : undefined;
  const single = params.category?.length === 1 ? categories?.find((c) => c.slug === params.category?.[0]) : undefined;
  const catLabel = single ? categoryLabel(single, dept) : undefined;
  const collection = params.collection ? COLLECTION_LABELS[params.collection] : undefined;

  const title =
    catLabel && deptLabel
      ? `${deptLabel}’s ${catLabel.toLowerCase()}`
      : (catLabel ??
        (params.sale ? (deptLabel ? `${deptLabel}’s sale` : 'Sale') : (collection ?? deptLabel ?? 'All clothing')));

  const crumbs: IListingHeading['crumbs'] = [{ label: 'Home', href: '/' }];
  if (dept && deptLabel) crumbs.push({ label: deptLabel, href: `/shop/${dept}` });
  crumbs.push({ label: catLabel ?? (params.sale ? 'Sale' : (collection ?? (deptLabel ? 'All' : 'Shop all'))) });
  return { title, crumbs };
};

export interface IActiveFilter {
  key: string;
  label: string;
  /** The change to the search that removes it. */
  remove: Partial<IListingSearch>;
}

/** Every filter the visitor can take off, in the order the panel lists them. The path's choices aren't here. */
export const activeFilters = (
  search: IListingSearch,
  fixed: IListingFixed,
  facets: IFacet[],
  categories: ICategory[] | undefined,
): IActiveFilter[] => {
  const out: IActiveFilter[] = [];
  const colorName = (slug: string) =>
    facets.find((f) => f.key === 'color')?.options.find((o) => o.value === slug)?.label ?? slug;
  const department = fixed.department ?? search.department;

  if (!fixed.department && search.department)
    out.push({ key: 'department', label: DEPARTMENTS[search.department], remove: { department: undefined } });
  if (!fixed.category)
    search.category?.forEach((slug) => {
      const category = categories?.find((c) => c.slug === slug);
      out.push({
        key: `category:${slug}`,
        label: category ? categoryLabel(category, department) : slug,
        remove: { category: search.category?.filter((c) => c !== slug) },
      });
    });
  if (search.collection)
    out.push({ key: 'collection', label: COLLECTION_LABELS[search.collection], remove: { collection: undefined } });
  search.size?.forEach((size) =>
    out.push({ key: `size:${size}`, label: `Size ${size}`, remove: { size: search.size?.filter((s) => s !== size) } }),
  );
  search.color?.forEach((color) =>
    out.push({
      key: `color:${color}`,
      label: colorName(color),
      remove: { color: search.color?.filter((c) => c !== color) },
    }),
  );
  if (search.priceMin !== undefined || search.priceMax !== undefined)
    out.push({
      key: 'price',
      label: priceLabel(search.priceMin, search.priceMax),
      remove: { priceMin: undefined, priceMax: undefined },
    });
  if (!fixed.sale && search.sale) out.push({ key: 'sale', label: 'On sale', remove: { sale: undefined } });
  if (search.inStock) out.push({ key: 'inStock', label: 'In stock', remove: { inStock: undefined } });
  return out;
};
