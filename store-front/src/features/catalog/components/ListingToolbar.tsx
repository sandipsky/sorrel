import { Icon, IconButton, Select } from '@/components/ui';
import { plural } from '@/lib';
import { LISTING_SORTS, type IListingSearch } from '../catalog.schemas';
import type { IListingSort } from '../catalog.types';
import { SORT_LABELS, type IActiveFilter } from '../catalog.utils';
import { ActiveFilters } from './ActiveFilters';
import './ListingToolbar.scss';

export type IGridDensity = 2 | 3 | 4;

export interface IListingToolbarProps {
  total: number | undefined;
  filters: IActiveFilter[];
  sort: IListingSort;
  onSort: (sort: IListingSort) => void;
  onRemoveFilter: (patch: Partial<IListingSearch>) => void;
  onClearFilters: () => void;
  /** Below 1025px the button opens the drawer; above it shows and hides the sidebar. */
  isDrawer: boolean;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  density: IGridDensity;
  onDensity: (density: IGridDensity) => void;
}

const DENSITIES: IGridDensity[] = [2, 3, 4];

/** The mockup's `.toolbar`: filters toggle, active filters, count, sort and grid density. Sticks under the header. */
export const ListingToolbar = ({
  total,
  filters,
  sort,
  onSort,
  onRemoveFilter,
  onClearFilters,
  isDrawer,
  filtersOpen,
  onToggleFilters,
  density,
  onDensity,
}: IListingToolbarProps) => (
  <div className="toolbar">
    <button
      type="button"
      className="toolbar-filter"
      aria-expanded={filtersOpen}
      aria-controls={isDrawer ? undefined : 'filters'}
      aria-haspopup={isDrawer ? 'dialog' : undefined}
      onClick={onToggleFilters}
    >
      <Icon name="sliders" size="sm" />
      <span>{isDrawer ? 'Filters' : filtersOpen ? 'Hide filters' : 'Show filters'}</span>
      {filters.length > 0 && (
        <span className="toolbar-filter-count num">
          {filters.length}
          <span className="visually-hidden"> active</span>
        </span>
      )}
    </button>

    <div className="toolbar-active" aria-live="polite">
      <ActiveFilters filters={filters} onRemove={onRemoveFilter} onClear={onClearFilters} />
    </div>

    <div className="toolbar-end">
      {total !== undefined && <span className="small muted hide-mobile num">{plural(total, 'piece')}</span>}
      <label className="toolbar-sort">
        <span className="small muted hide-mobile">Sort by</span>
        <Select bare value={sort} onChange={(e) => onSort(e.target.value as IListingSort)} aria-label="Sort products">
          {LISTING_SORTS.map((s) => (
            <option key={s} value={s}>
              {SORT_LABELS[s]}
            </option>
          ))}
        </Select>
      </label>
      <div className="toolbar-view hide-tablet" role="group" aria-label="Grid density">
        {DENSITIES.map((n) => (
          <IconButton
            key={n}
            icon={`grid-${n}`}
            size="sm"
            label={`${n} columns`}
            pressed={density === n}
            onClick={() => onDensity(n)}
          />
        ))}
      </div>
    </div>
  </div>
);
