import type { ComponentProps, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import './Check.scss';

export interface ICheckProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: ReactNode;
  /** A number at the far end: how many products a filter option matches. */
  count?: number;
}

const Check = ({ type, label, count, className, ...props }: ICheckProps & { type: 'checkbox' | 'radio' }) => (
  <label className={cx('check', className)}>
    <input type={type} {...props} />
    <span>{label}</span>
    {count !== undefined && <span className="check-count">{count}</span>}
  </label>
);

/** A native checkbox, restyled (`.check`). Accepts register() from React Hook Form. */
export const Checkbox = (props: ICheckProps) => <Check type="checkbox" {...props} />;

/** A native radio, restyled (`.check`). */
export const Radio = (props: ICheckProps) => <Check type="radio" {...props} />;

export interface ISwitchProps extends Omit<ComponentProps<'input'>, 'type' | 'role'> {
  label: ReactNode;
  description?: ReactNode;
}

/** An on/off setting: a checkbox with role="switch" (`.switch`). */
export const Switch = ({ label, description, className, ...props }: ISwitchProps) => (
  <label className={cx('switch', className)}>
    <input type="checkbox" role="switch" {...props} />
    <span>
      <span className="switch-label">{label}</span>
      {description && <span className="switch-desc">{description}</span>}
    </span>
  </label>
);
