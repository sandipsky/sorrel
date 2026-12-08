import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { ProductCard, ProductGrid, ProductGridSkeleton } from '@/components/commerce';
import { PageHead } from '@/components/layout';
import { Alert, Button, Drawer, EmptyState, Input } from '@/components/ui';
import { BREAKPOINTS, STORAGE_KEYS } from '@/constants';
import { NotFound, usePageTitle } from '@/features/content';
import { useLocalStorage, useMediaQuery } from '@/hooks';
import { plural } from '@/lib';
import type { IListingSearch } from '../catalog.schemas';
import { listingQuery, useCategories } from '../catalog.query';
import { activeFilters, isDepartment, listingHeading, listingParams, type IListingFixed } from '../catalog.utils';
import { FilterPanel } from './FilterPanel';
import { ListingEmpty } from './ListingEmpty';
import { ListingToolbar, type IGridDensity } from './ListingToolbar';
import { LoadMore } from './LoadMore';
import { PromoTile } from './PromoTile';
import { SubcategoryChips } from './SubcategoryChips';
import { useListingSearch } from './useListingSearch';
import './ListingPage.scss';

export interface IListingPageProps {
  /** From the path: /shop/women, /shop/women/knitwear. */
  department?: string;
  category?: string;
  /** /shop/sale */
  sale?: boolean;
  /** /search */
  q?: string;
  search: IListingSearch;
}

/**
 * One page for /shop, /shop/$department[/$category], /shop/sale and /search. Everything that
 * changes the list lives in the URL, so a filtered listing can be shared and Back undoes a filter.
 */
export const ListingPage = ({ department, category, sale, q, search }: IListingPageProps) => {
  const { data: categories } = useCategories();

  // A department or category that isn't in the catalogue is a missing page, not an empty listing.
  if (department !== undefined && !isDepartment(department)) return <NotFound />;
  if (category && categories) {
    const known = categories.find((c) => c.slug === category);
    if (!known || (isDepartment(department) && !known.departments.includes(department))) return <NotFound />;
  }

  const fixed: IListingFixed = { department: isDepartment(department) ? department : undefined, category, sale, q };
  return <Listing fixed={fixed} search={search} />;
};

const Listing = ({ fixed, search }: { fixed: IListingFixed; search: IListingSearch }) => {
  const { data: categories } = useCategories();
  const { set, setPage, clear } = useListingSearch();
  const isDrawer = useMediaQuery(BREAKPOINTS.tablet);
  const [density, setDensity] = useLocalStorage<IGridDensity>(STORAGE_KEYS.gridDensity, 3);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isSearch = fixed.q !== undefined;
  const params = listingParams(fixed, search);
  const query = useInfiniteQuery({
    ...listingQuery(params),
    enabled: !isSearch || !!fixed.q,
    // Keep the old cards and facets on screen while a filter change loads.
    placeholderData: keepPreviousData,
  });
  const { data, isPending, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  const heading = listingHeading(fixed, params, categories);
  usePageTitle(heading.title);

  // Back to a listing that had "Load more" pressed: fetch the same number of pages again.
  const loadedPages = data?.pages.length ?? 0;
  const wantedPages = search.page ?? 1;
  useEffect(() => {
    if (loadedPages > 0 && loadedPages < wantedPages && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [loadedPages, wantedPages, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const first = data?.pages[0];
  const facets = first?.facets ?? [];
  const total = first?.total;
  const products = data?.pages.flatMap((p) => p.results) ?? [];
  const filters = activeFilters(search, fixed, facets, categories);
  // The API's own default: newest first for new arrivals, the shop's order otherwise.
  const defaultSort = params.collection === 'new' ? 'newest' : 'featured';
  const sort = search.sort ?? defaultSort;

  // The editorial tile: only on the plain, unfiltered view, where it can't hide a match.
  const cols = isDrawer ? 3 : density;
  const pristine =
    !isSearch && !filters.length && !fixed.category && !fixed.sale && !search.sort && products.length > 6 && cols > 2;
  const promoAt = cols === 4 ? 6 : 4;
  const promoHref = fixed.department ? `/shop/${fixed.department}/knitwear` : '/shop?category=knitwear';

  const panel = <FilterPanel facets={facets} search={search} fixed={fixed} onChange={set} />;
  const filtersOpen = isDrawer ? drawerOpen : sidebarOpen;

  const onClearAll = () => {
    clear();
    setDrawerOpen(false);
  };

  const onLoadMore = async () => {
    const result = await fetchNextPage();
    const pages = result.data?.pages.length;
    if (pages) setPage(pages);
  };

  if (isSearch && !fixed.q) {
    return (
      <div className="container">
        <PageHead title={heading.title} crumbs={heading.crumbs} />
        <SearchForm q="" />
        <EmptyState icon="search" title="What are you looking for?">
          Search by name, colour or cloth: “merino”, “olive”, “trench”.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container">
      <PageHead title={heading.title} count={total} crumbs={heading.crumbs} />
      {isSearch ? (
        <SearchForm q={fixed.q ?? ''} />
      ) : (
        <SubcategoryChips
          options={facets.find((f) => f.key === 'category')?.options ?? []}
          categories={categories}
          fixed={fixed}
        />
      )}

      <ListingToolbar
        total={total}
        filters={filters}
        sort={sort}
        onSort={(next) => set({ sort: next === defaultSort ? undefined : next })}
        onRemoveFilter={set}
        onClearFilters={onClearAll}
        isDrawer={isDrawer}
        filtersOpen={filtersOpen}
        onToggleFilters={() => (isDrawer ? setDrawerOpen(true) : setSidebarOpen((o) => !o))}
        density={density}
        onDensity={setDensity}
      />

      <div className={`plp${!isDrawer && !sidebarOpen ? ' is-collapsed' : ''}`}>
        {!isDrawer && sidebarOpen && (
          <aside className="filters" id="filters" aria-label="Filters">
            {panel}
          </aside>
        )}

        <section className="plp-main" aria-label="Products" aria-busy={isPending || undefined}>
          {isError && !data ? (
            <Alert tone="danger" title="The products didn’t load." role="alert">
              <p>Check your connection and try again.</p>
              <Button className="mt-4" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            </Alert>
          ) : isPending ? (
            <ProductGridSkeleton count={cols * 2} columns={cols} />
          ) : products.length === 0 ? (
            <ListingEmpty q={fixed.q} filtered={filters.length > 0} onClear={onClearAll} />
          ) : (
            <>
              <ProductGrid columns={cols}>
                {products.map((p, i) => (
                  <ListingCell key={p.id} index={i} promoAt={pristine ? promoAt : -1} promoHref={promoHref}>
                    <ProductCard product={p} priority={i < cols} />
                  </ListingCell>
                ))}
              </ProductGrid>
              <LoadMore
                shown={products.length}
                total={total ?? products.length}
                hasMore={!!hasNextPage}
                loading={isFetchingNextPage}
                onLoadMore={() => void onLoadMore()}
              />
            </>
          )}
        </section>
      </div>

      {isDrawer && (
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          side="left"
          title="Filters"
          closeLabel="Close filters"
          className="filters-drawer"
          footer={
            <div className="filters-foot">
              <Button variant="secondary" onClick={onClearAll} disabled={!filters.length}>
                Clear all
              </Button>
              <Button onClick={() => setDrawerOpen(false)}>
                Show {total !== undefined ? plural(total, 'piece') : 'pieces'}
              </Button>
            </div>
          }
        >
          {panel}
        </Drawer>
      )}
    </div>
  );
};

/** A card, with the editorial tile slotted in before it when it's the tile's turn. */
const ListingCell = ({
  index,
  promoAt,
  promoHref,
  children,
}: {
  index: number;
  promoAt: number;
  promoHref: string;
  children: ReactNode;
}) => (
  <>
    {index === promoAt && <PromoTile href={promoHref} />}
    {children}
  </>
);

/** /search's own search box, so a term can be changed without opening the header's panel. */
const SearchForm = ({ q }: { q: string }) => {
  const navigate = useNavigate();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get('q') ?? '').trim();
    void navigate({ to: '/search', search: { q: value || undefined } });
  };
  return (
    <form className="listing-search" role="search" onSubmit={onSubmit} key={q}>
      <Input
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search for coats, knitwear, shirts…"
        aria-label="Search products"
        autoComplete="off"
      />
      <Button type="submit" icon="search">
        Search
      </Button>
    </form>
  );
};
