import { Accordion, AccordionItem, Checkbox, Radio, Swatch, Switch } from '@/components/ui';
import type { IListingSearch } from '../catalog.schemas';
import type { IFacet, IFacetOption } from '../catalog.types';
import { priceBand, priceBandValue, toggleValue, type IListingFixed } from '../catalog.utils';
import './FilterPanel.scss';

export interface IFilterPanelProps {
  facets: IFacet[];
  search: IListingSearch;
  fixed: IListingFixed;
  onChange: (patch: Partial<IListingSearch>) => void;
}

const optionsOf = (facets: IFacet[], key: IFacet['key']): IFacetOption[] =>
  facets.find((f) => f.key === key)?.options ?? [];

/**
 * The filter controls: department, size, colour, price, on sale, in stock. The sidebar from 1025px
 * up and a drawer below; ListingPage decides which. Counts come from the listing's facets.
 */
export const FilterPanel = ({ facets, search, fixed, onChange }: IFilterPanelProps) => {
  const departments = optionsOf(facets, 'department');
  const sizes = optionsOf(facets, 'size');
  const colors = optionsOf(facets, 'color');
  const prices = optionsOf(facets, 'price');
  const band = priceBandValue(search);

  return (
    <div className="filters-body">
      <Accordion>
        {!fixed.department && departments.length > 0 && (
          <AccordionItem title="Department" defaultOpen>
            <div className="filters-list">
              <Radio
                name="department"
                label="All"
                checked={!search.department}
                onChange={() => onChange({ department: undefined })}
              />
              {departments.map((o) => (
                <Radio
                  key={o.value}
                  name="department"
                  label={o.label}
                  count={o.count}
                  checked={search.department === o.value}
                  onChange={() => onChange({ department: o.value as IListingSearch['department'] })}
                />
              ))}
            </div>
          </AccordionItem>
        )}

        {sizes.length > 0 && (
          <AccordionItem title="Size" defaultOpen>
            <fieldset className="filters-fieldset">
              <legend className="visually-hidden">Size</legend>
              <div className="size-list">
                {sizes.map((o) => (
                  <label key={o.value}>
                    <input
                      className="visually-hidden"
                      type="checkbox"
                      name="size"
                      value={o.value}
                      checked={!!search.size?.includes(o.value)}
                      onChange={() => onChange({ size: toggleValue(search.size, o.value) })}
                    />
                    <span className="size sm">
                      {o.label}
                      <span className="visually-hidden">, {o.count} pieces</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {search.inStock && <p className="small muted mt-3">Only pieces in stock in your size.</p>}
          </AccordionItem>
        )}

        {colors.length > 0 && (
          <AccordionItem title="Colour" defaultOpen>
            <div className="filters-list">
              {colors.map((o) => (
                <Checkbox
                  key={o.value}
                  name="color"
                  value={o.value}
                  label={
                    <span className="filters-color">
                      {o.hex && <Swatch hex={o.hex} size="sm" />}
                      {o.label}
                    </span>
                  }
                  count={o.count}
                  checked={!!search.color?.includes(o.value)}
                  onChange={() => onChange({ color: toggleValue(search.color, o.value) })}
                />
              ))}
            </div>
          </AccordionItem>
        )}

        {prices.length > 0 && (
          <AccordionItem title="Price" defaultOpen>
            <div className="filters-list">
              <Radio
                name="price"
                label="Any price"
                checked={!band}
                onChange={() => onChange({ priceMin: undefined, priceMax: undefined })}
              />
              {prices.map((o) => (
                <Radio
                  key={o.value}
                  name="price"
                  label={o.label}
                  count={o.count}
                  checked={band === o.value}
                  onChange={() => onChange(priceBand(o.value))}
                />
              ))}
            </div>
          </AccordionItem>
        )}
      </Accordion>

      <div className="filters-switches">
        {!fixed.sale && (
          <Switch
            label="On sale"
            checked={!!search.sale}
            onChange={(e) => onChange({ sale: e.target.checked || undefined })}
          />
        )}
        <Switch
          label="Hide sold out"
          checked={!!search.inStock}
          onChange={(e) => onChange({ inStock: e.target.checked || undefined })}
        />
      </div>
    </div>
  );
};
