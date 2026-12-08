import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { HrefLink } from '../HrefLink';
import { Icon } from '../Icon';
import './Chip.scss';

export interface IChipProps {
  /** Pressed (a toggle) or current (a link). */
  selected?: boolean;
  /** A small number after the label. */
  count?: number;
  /** Adds a ×. The whole chip removes, as in "Size: M ×" above the listing. */
  onRemove?: () => void;
  onClick?: () => void;
  href?: string;
  size?: 'sm' | 'md';
  /** Overrides the accessible name, e.g. "Remove filter: size M". */
  'aria-label'?: string;
  className?: string;
  children: ReactNode;
}

/** The mockup's `.chip`: a pill for subcategories, filters and quick choices. */
export const Chip = ({ selected, count, onRemove, onClick, href, size = 'md', className, children, ...aria }: IChipProps) => {
  const classes = cx('chip', size === 'sm' && 'sm', selected && 'is-active', className);
  const inner = (
    <>
      {children}
      {count !== undefined && <sup>{count}</sup>}
      {onRemove && <Icon name="close" />}
    </>
  );
  if (href !== undefined) {
    return (
      <HrefLink className={classes} href={href} aria-current={selected ? 'true' : undefined} {...aria}>
        {inner}
      </HrefLink>
    );
  }
  return (
    <button
      type="button"
      className={classes}
      aria-pressed={onRemove ? undefined : selected}
      onClick={onRemove ?? onClick}
      {...aria}
    >
      {inner}
    </button>
  );
};

export interface ISegmentedProps<T extends string> {
  options: { value: T; label: ReactNode; ariaLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group. */
  label: string;
  className?: string;
}

/** The mockup's `.segmented`: two to four views of the same thing, e.g. in / cm. */
export const Segmented = <T extends string>({ options, value, onChange, label, className }: ISegmentedProps<T>) => (
  <div className={cx('segmented', className)} role="group" aria-label={label}>
    {options.map((o) => (
      <button key={o.value} type="button" aria-pressed={o.value === value} aria-label={o.ariaLabel} onClick={() => onChange(o.value)}>
        {o.label}
      </button>
    ))}
  </div>
);
