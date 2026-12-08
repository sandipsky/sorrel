import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import './Badge.scss';

export type IBadgeTone = 'default' | 'sale' | 'dark' | 'pine' | 'outline' | 'muted';

/** The mockup's `.badge`: a small uppercase tag on product images and in summaries. */
export const Badge = ({ tone = 'default', className, children }: { tone?: IBadgeTone; className?: string; children: ReactNode }) => (
  <span className={cx('badge', tone !== 'default' && tone, className)}>{children}</span>
);

export type IStatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

/** The mockup's `.status`: a pill with a dot, for order states. */
export const Status = ({ tone = 'neutral', className, children }: { tone?: IStatusTone; className?: string; children: ReactNode }) => (
  <span className={cx('status', tone !== 'neutral' && tone, className)}>{children}</span>
);
