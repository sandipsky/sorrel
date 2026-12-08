import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from '../Icon';
import './Feedback.scss';

export type IAlertTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const ALERT_ICONS: Record<IAlertTone, IconName> = {
  neutral: 'info',
  success: 'check-circle',
  warning: 'alert',
  danger: 'x-circle',
  info: 'info',
};

export interface IAlertProps {
  tone?: IAlertTone;
  title?: ReactNode;
  /** "alert" announces it at once (errors after a submit); "status" politely. Leave out for static notes. */
  role?: 'alert' | 'status';
  className?: string;
  children?: ReactNode;
}

/** The mockup's `.alert`: an inline message with a coloured edge. */
export const Alert = ({ tone = 'neutral', title, role, className, children }: IAlertProps) => (
  <div className={cx('alert', tone !== 'neutral' && tone, className)} role={role}>
    <Icon name={ALERT_ICONS[tone]} />
    <div>
      {title && <strong>{title}</strong>}
      {title && children && ' '}
      {children}
    </div>
  </div>
);

export interface IEmptyStateProps {
  icon: IconName;
  title: ReactNode;
  /** The heading level: h2 on a page, h3 inside a drawer. */
  as?: 'h2' | 'h3';
  /** Buttons or links. */
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** The mockup's `.empty`: an icon in a circle, a heading, a line of help and a way forward. */
export const EmptyState = ({ icon, title, as: Heading = 'h2', action, className, children }: IEmptyStateProps) => (
  <div className={cx('empty', className)}>
    <div className="empty-icon">
      <Icon name={icon} size="lg" />
    </div>
    <Heading className={Heading === 'h2' ? 'h2' : 'h3'}>{title}</Heading>
    {children && <p>{children}</p>}
    {action}
  </div>
);

export interface ISkeletonProps {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  /** For an image placeholder: '4x5', '1x1' … */
  ratio?: '4x5' | '3x4' | '1x1' | '3x2' | '16x9' | '2x3';
  className?: string;
}

/** The mockup's `.skeleton`: a shimmering placeholder while content loads. Hidden from screen readers. */
export const Skeleton = ({ width, height = '1em', ratio, className }: ISkeletonProps) => (
  <span
    className={cx('skeleton', ratio && `media ratio-${ratio}`, className)}
    style={{ display: 'block', width, height: ratio ? undefined : height }}
    aria-hidden="true"
  />
);

export interface IPanelProps {
  tone?: 'default' | 'sunken';
  flush?: boolean;
  title?: ReactNode;
  /** At the head's far end, e.g. an "Edit" link. */
  action?: ReactNode;
  as?: 'div' | 'section' | 'aside';
  className?: string;
  children?: ReactNode;
}

/** The mockup's `.panel`: a bordered box, or a sunken one for summaries. */
export const Panel = ({ tone = 'default', flush, title, action, as: Tag = 'div', className, children }: IPanelProps) => (
  <Tag className={cx('panel', tone === 'sunken' && 'sunken', flush && 'flush', className)}>
    {(title || action) && (
      <div className="panel-head">
        {typeof title === 'string' ? <h2 className="h4">{title}</h2> : title}
        {action}
      </div>
    )}
    {children}
  </Tag>
);

/** The mockup's `.divider`: a rule with words in the middle — "or pay faster with". */
export const Divider = ({ className, children }: { className?: string; children?: ReactNode }) => (
  <div className={cx('divider', className)} role={children ? undefined : 'separator'}>
    {children}
  </div>
);

/** The mockup's `.notice`: an inline stock note with a coloured dot. */
export const StockNotice = ({ level = 'ok', className, children }: { level?: 'ok' | 'low'; className?: string; children: ReactNode }) => (
  <p className={cx('notice', level === 'low' && 'low', className)}>
    <span className="notice-dot" aria-hidden="true" />
    {children}
  </p>
);

/** A spinning ring, for waits that take a few seconds (payment processing). */
export const Spinner = ({ label = 'Loading', className }: { label?: string; className?: string }) => (
  <span className={cx('spinner', className)} role="status">
    <span className="visually-hidden">{label}</span>
  </span>
);
