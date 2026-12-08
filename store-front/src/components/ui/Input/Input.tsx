import { useState, type ComponentProps, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { useFieldControl } from '../Field';
import { IconButton } from '../IconButton';
import './Input.scss';

export interface IInputProps extends ComponentProps<'input'> {
  /** Shown inside the field's start: an icon, a currency sign. Decorative. */
  leading?: ReactNode;
  /** Shown inside the field's end: an icon, or a small button. */
  trailing?: ReactNode;
}

/**
 * The mockup's `.input`. Inside a Field it picks up the id and aria wiring.
 * Accepts React Hook Form's register() spread, ref included.
 */
export const Input = ({ leading, trailing, className, ...props }: IInputProps) => {
  const control = useFieldControl();
  const input = <input className={cx('input', className)} {...control} {...props} />;
  if (!leading && !trailing) return input;
  return (
    <div className={cx('input-wrap', !!leading && 'lead')}>
      {leading && <span className="input-wrap-start">{leading}</span>}
      {input}
      {trailing && <span className="input-wrap-end">{trailing}</span>}
    </div>
  );
};

/** Text with a show / hide toggle. */
export const PasswordInput = ({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) => {
  const control = useFieldControl();
  const [shown, setShown] = useState(false);
  return (
    <div className="input-wrap">
      <input className={cx('input', className)} type={shown ? 'text' : 'password'} {...control} {...props} />
      <span className="input-wrap-end">
        <IconButton
          icon={shown ? 'eye-off' : 'eye'}
          size="sm"
          label={shown ? 'Hide password' : 'Show password'}
          pressed={shown}
          onClick={() => setShown((s) => !s)}
        />
      </span>
    </div>
  );
};

export interface ISelectProps extends ComponentProps<'select'> {
  /** No border, sized to its text: the listing's sort. */
  bare?: boolean;
}

/** A native select: the best picker on phones. */
export const Select = ({ bare, className, children, ...props }: ISelectProps) => {
  const control = useFieldControl();
  return (
    <select className={cx('select', bare && 'bare', className)} {...control} {...props}>
      {children}
    </select>
  );
};

export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => {
  const control = useFieldControl();
  return <textarea className={cx('textarea', className)} {...control} {...props} />;
};
