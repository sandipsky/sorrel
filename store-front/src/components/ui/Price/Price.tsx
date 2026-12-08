import type { CSSProperties } from 'react';
import { cx } from '@/lib/cx';
import { formatMoney } from '@/lib/format';
import type { IMoney } from '@/types';
import { HrefLink } from '../HrefLink';
import './Price.scss';

export interface IPriceProps {
  value: IMoney;
  /** The original price. Shown struck through only when higher than `value`. */
  compareAt?: IMoney | null;
  className?: string;
}

/** The mockup's `.price`. On sale it reads "Was $78, Now $62" to screen readers. */
export const Price = ({ value, compareAt, className }: IPriceProps) => {
  if (compareAt && compareAt.amount > value.amount) {
    return (
      <span className={cx('price', className)}>
        <span className="visually-hidden">Was</span>
        <s className="price-was">{formatMoney(compareAt)}</s>
        <span className="visually-hidden">Now</span>
        <span className="price-now sale">{formatMoney(value)}</span>
      </span>
    );
  }
  return <span className={cx('price', className)}>{formatMoney(value)}</span>;
};

export interface IRatingProps {
  /** 0–5, decimals allowed. */
  value: number;
  /** How many reviews; shown in brackets. */
  count?: number;
  size?: 'md' | 'lg';
  /** Links the rating, e.g. to the reviews section. */
  href?: string;
  className?: string;
}

/** The mockup's `.stars` and `.rating`: stars filled to the average, with the count. */
export const Rating = ({ value, count, size = 'md', href, className }: IRatingProps) => {
  const label = `Rated ${value.toFixed(1)} out of 5${count !== undefined ? `, ${count} reviews` : ''}`;
  const inner = (
    <>
      <span className={cx('stars', size === 'lg' && 'lg')} style={{ '--v': value } as CSSProperties} aria-hidden="true" />
      {count !== undefined && (
        <span className="muted" aria-hidden="true">
          ({count})
        </span>
      )}
      <span className="visually-hidden">{label}</span>
    </>
  );
  if (href) {
    return (
      <HrefLink className={cx('rating', className)} href={href}>
        {inner}
      </HrefLink>
    );
  }
  return <span className={cx('rating', className)}>{inner}</span>;
};
