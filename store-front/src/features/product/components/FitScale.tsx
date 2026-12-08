import type { CSSProperties } from 'react';
import { cx } from '@/lib';
import { fitLabel } from '../product.utils';
import './FitScale.scss';

export interface IFitScaleProps {
  /** -2 (runs small) … 0 (true to size) … 2 (runs large). */
  value: number;
  /** A small heading above the track: "How it fits". */
  heading?: string;
  className?: string;
}

/** The mockup's `.fit-scale`: a dot on a line from "Runs small" to "Runs large". */
export const FitScale = ({ value, heading, className }: IFitScaleProps) => {
  const clamped = Math.max(-2, Math.min(2, value));
  return (
    <div className={cx('fit-scale', className)}>
      {heading && <p className="label muted mb-4">{heading}</p>}
      <p className="visually-hidden">Customers say: {fitLabel(clamped).toLowerCase()}.</p>
      <div className="fit-scale-track" aria-hidden="true">
        <span className="fit-scale-dot" style={{ '--x': `${50 + clamped * 25}%` } as CSSProperties} />
      </div>
      <div className="fit-scale-labels" aria-hidden="true">
        <span>Runs small</span>
        <span>True to size</span>
        <span>Runs large</span>
      </div>
    </div>
  );
};
