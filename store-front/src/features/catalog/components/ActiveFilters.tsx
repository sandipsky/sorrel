import { Chip } from '@/components/ui';
import type { IListingSearch } from '../catalog.schemas';
import type { IActiveFilter } from '../catalog.utils';

export interface IActiveFiltersProps {
  filters: IActiveFilter[];
  onRemove: (patch: Partial<IListingSearch>) => void;
  onClear: () => void;
}

/** Removable chips for the filters in use, and "Clear all". */
export const ActiveFilters = ({ filters, onRemove, onClear }: IActiveFiltersProps) => {
  if (!filters.length) return null;
  return (
    <>
      {filters.map((f) => (
        <Chip key={f.key} size="sm" onRemove={() => onRemove(f.remove)} aria-label={`Remove filter: ${f.label}`}>
          {f.label}
        </Chip>
      ))}
      <button type="button" className="toolbar-clear" onClick={onClear}>
        Clear all
      </button>
    </>
  );
};
