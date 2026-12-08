import { useNavigate } from '@tanstack/react-router';
import type { IListingSearch } from '../catalog.schemas';
import { tidySearch } from '../catalog.utils';

type ISearch = IListingSearch & { q?: string };

/**
 * Changes the listing's filters in the URL, on whichever listing route is showing. Each change is a
 * history entry, so Back undoes it; the scroll position stays put. A filter change starts again
 * from the first page.
 */
export const useListingSearch = () => {
  const navigate = useNavigate();

  // `to: '.'` keeps whichever of the five listing routes is showing. Without a fixed `from` the router
  // types `prev` as every route's search at once, hence the cast; the listing schemas are the real check.
  const go = (next: (prev: ISearch) => ISearch, replace = false) =>
    void navigate({
      to: '.',
      search: (prev: ISearch) => tidySearch(next(prev)),
      replace,
      resetScroll: false,
    } as never);

  return {
    /** Merges filter changes and drops `page`. */
    set: (patch: Partial<ISearch>) => go((prev) => ({ ...prev, page: undefined, ...patch })),
    /** "Load more": records how many pages are showing without a new history entry. */
    setPage: (page: number) => go((prev) => ({ ...prev, page }), true),
    /** "Clear all": keeps the search term and the sort order. */
    clear: () => go((prev) => ({ q: prev.q, sort: prev.sort })),
  };
};
