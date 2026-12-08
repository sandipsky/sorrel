import { Button, EmptyState } from '@/components/ui';

export interface IListingEmptyProps {
  /** The search term, on /search. */
  q?: string;
  /** Filters are what emptied the list: offer to clear them. */
  filtered: boolean;
  onClear: () => void;
}

/** Nothing matches: says why, and offers a way out. */
export const ListingEmpty = ({ q, filtered, onClear }: IListingEmptyProps) => {
  if (filtered) {
    return (
      <EmptyState
        icon="hanger"
        title="Nothing matches those filters"
        action={<Button onClick={onClear}>Clear all filters</Button>}
      >
        Try removing a size or price range — or clear everything and start again.
      </EmptyState>
    );
  }
  if (q) {
    return (
      <EmptyState icon="search" title={`Nothing matched “${q}”`} action={<Button href="/shop">Shop all</Button>}>
        Check the spelling, or try a broader word like “coat” or “knit”.
      </EmptyState>
    );
  }
  return (
    <EmptyState icon="hanger" title="Nothing here yet" action={<Button href="/shop">Shop all</Button>}>
      This part of the shop is empty for now. New pieces arrive every few weeks.
    </EmptyState>
  );
};
