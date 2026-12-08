import { Link } from '@tanstack/react-router';
import type { IListingSearch } from '../catalog.schemas';
import type { ICategory, IFacetOption } from '../catalog.types';
import { categoryLabel } from '../catalog.query';
import type { IListingFixed } from '../catalog.utils';
import './SubcategoryChips.scss';

export interface ISubcategoryChipsProps {
  /** The category facet: counts ignore the category itself, so every option stays visible. */
  options: IFacetOption[];
  categories: ICategory[] | undefined;
  fixed: IListingFixed;
}

// The router marks the chip for the current page (aria-current="page"); `is-active` styles it.
const ACTIVE = { className: 'is-active' };
const keep = (prev: IListingSearch) => ({ ...prev, page: undefined });

/**
 * The mockup's `.subcats`: quick links to each category, with counts. On /shop/women they are paths
 * (/shop/women/knitwear); elsewhere they set ?category=. Either way the other filters are kept.
 */
export const SubcategoryChips = ({ options, categories, fixed }: ISubcategoryChipsProps) => {
  if (options.length < 2 && !fixed.category) return null;
  const department = fixed.department;
  const all = options.reduce((n, o) => n + o.count, 0);
  const label = (o: IFacetOption) => {
    const category = categories?.find((c) => c.slug === o.value);
    return category ? categoryLabel(category, department) : o.label;
  };

  if (department) {
    const pathOnly = { exact: true, includeSearch: false };
    return (
      <nav className="subcats" aria-label="Categories">
        <Link
          className="chip"
          to="/shop/$department"
          params={{ department }}
          search={keep as never}
          activeOptions={pathOnly}
          activeProps={ACTIVE}
          resetScroll={false}
        >
          All <sup className="num">{all}</sup>
        </Link>
        {options.map((o) => (
          <Link
            key={o.value}
            className="chip"
            to="/shop/$department/$category"
            params={{ department, category: o.value }}
            search={keep as never}
            activeOptions={pathOnly}
            activeProps={ACTIVE}
            resetScroll={false}
          >
            {label(o)} <sup className="num">{o.count}</sup>
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="subcats" aria-label="Categories">
      <Link
        className="chip"
        to="."
        search={((prev: IListingSearch) => ({ ...keep(prev), category: undefined })) as never}
        activeOptions={{ exact: true }}
        activeProps={ACTIVE}
        resetScroll={false}
      >
        All <sup className="num">{all}</sup>
      </Link>
      {options.map((o) => (
        <Link
          key={o.value}
          className="chip"
          to="."
          search={((prev: IListingSearch) => ({ ...keep(prev), category: [o.value] })) as never}
          activeOptions={{ exact: true }}
          activeProps={ACTIVE}
          resetScroll={false}
        >
          {label(o)} <sup className="num">{o.count}</sup>
        </Link>
      ))}
    </nav>
  );
};
