import { Icon } from '@/components/ui';
import { formatMoney } from '@/lib';
import type { IMoney } from '@/types';
import { ORDER_SUMMARY_ID } from './OrderSummary';

/** Below 1025px: the bar above the form that shows or hides the order summary, with the total. */
export const MobileSummaryBar = ({ total, open, onToggle }: { total: IMoney; open: boolean; onToggle: () => void }) => (
  <button type="button" className="co-toggle" aria-expanded={open} aria-controls={ORDER_SUMMARY_ID} onClick={onToggle}>
    <span className="co-toggle-label">
      <Icon name="bag" /> {open ? 'Hide order summary' : 'Show order summary'}
      <Icon name="chevron-down" size="sm" className="co-toggle-chev" />
    </span>
    <strong className="num">{formatMoney(total)}</strong>
  </button>
);
