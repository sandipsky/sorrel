import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, HrefLink, Modal, Segmented, Skeleton, Tabs, tabPanelProps } from '@/components/ui';
import { STORAGE_KEYS } from '@/constants';
import { useLocalStorage } from '@/hooks';
import type { IProduct } from '@/types';
import { sizeGuideQuery } from '../product.query';
import type { ISizeGuide } from '../product.types';
import './SizeGuideModal.scss';

type IUnit = 'in' | 'cm';
type ITab = 'chart' | 'measure';

/** Converts every number in a cell ("32–34") between inches and centimetres. Sizes and labels pass through. */
const convert = (cell: string, from: IUnit, to: IUnit) => {
  if (from === to) return cell;
  return cell.replace(/\d+(\.\d+)?/g, (n) => {
    const value = from === 'in' ? parseFloat(n) * 2.54 : parseFloat(n) / 2.54;
    return to === 'cm' ? String(Math.round(value)) : String(Math.round(value * 2) / 2);
  });
};

const MEASURE = [
  ['Chest', 'Measure around the fullest part, keeping the tape level under your arms.'],
  ['Waist', 'Measure around your natural waistline — the narrowest part of your torso.'],
  ['Hip', 'Stand with feet together and measure around the fullest part of your hips.'],
  ['Sleeve', 'From the centre back of your neck, across the shoulder and down to the wrist.'],
] as const;

const SizeTable = ({ guide, unit }: { guide: ISizeGuide; unit: IUnit }) => (
  <div className="table-scroll">
    <table className="table">
      <thead>
        <tr>
          {guide.columns.map((c, i) => (
            <th key={c} scope="col">
              {c}
              {i > 0 && <span className="muted"> ({unit})</span>}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {guide.rows.map((row) => (
          <tr key={row[0]}>
            {row.map((cell, i) =>
              i === 0 ? (
                <th key={i} scope="row">
                  {cell}
                </th>
              ) : (
                <td key={i} className="num">
                  {convert(cell, guide.unit, unit)}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export interface ISizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  product: IProduct;
}

/** The size chart for the product's category, in inches or centimetres (remembered), and how to measure. */
export const SizeGuideModal = ({ open, onClose, product }: ISizeGuideModalProps) => {
  const id = product.sizeGuideId;
  const { data: guide, isPending, isError } = useQuery({ ...sizeGuideQuery(id ?? ''), enabled: open && !!id });
  const [unit, setUnit] = useLocalStorage<IUnit>(STORAGE_KEYS.sizeUnits, 'in');
  const [tab, setTab] = useState<ITab>('chart');

  return (
    <Modal open={open} onClose={onClose} title={guide ? `Size guide — ${guide.name}` : 'Size guide'} width={760}>
      <div className="size-guide-bar">
        <Tabs<ITab>
          items={[
            { value: 'chart', label: 'Size chart' },
            { value: 'measure', label: 'How to measure' },
          ]}
          value={tab}
          onChange={setTab}
          label="Size guide"
          idPrefix="size-guide"
          variant="bare"
        />
        {tab === 'chart' && (
          <Segmented<IUnit>
            label="Units"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'in', label: 'in', ariaLabel: 'Inches' },
              { value: 'cm', label: 'cm', ariaLabel: 'Centimetres' },
            ]}
          />
        )}
      </div>

      {tab === 'chart' ? (
        <div {...tabPanelProps('size-guide', 'chart')}>
          {guide ? (
            <SizeTable guide={guide} unit={unit} />
          ) : isError || !id ? (
            <Alert tone="warning">We couldn’t load the size chart. Try again in a moment.</Alert>
          ) : (
            isPending && <Skeleton height={220} />
          )}
          {product.details.fit && (
            <Alert className="mt-6">
              <strong>{product.details.fit}</strong>
            </Alert>
          )}
        </div>
      ) : (
        <div {...tabPanelProps('size-guide', 'measure')}>
          <ol className="measure">
            {MEASURE.map(([title, text], i) => (
              <li key={title}>
                <span className="index">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="h5">{title}</h3>
                  <p className="muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="small muted mt-6">
        Still not sure?{' '}
        <HrefLink className="link" href="/help" onClick={onClose}>
          Ask our fit team
        </HrefLink>{' '}
        — we reply within a few hours.
      </p>
    </Modal>
  );
};
