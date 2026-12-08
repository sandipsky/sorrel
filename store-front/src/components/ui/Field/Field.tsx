import { useId, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Icon } from '../Icon';
import { FieldContext } from './fieldContext';
import './Field.scss';

export interface IFieldProps {
  label?: ReactNode;
  /** Shown under the control until there is an error. */
  hint?: ReactNode;
  /** The validation message. Replaces the hint and marks the control invalid. */
  error?: string;
  /** Adds "Optional" beside the label. Required is the default, so it isn't marked. */
  optional?: boolean;
  /** Something at the label's far end, e.g. a "Forgot password?" link. */
  labelAside?: ReactNode;
  /** Use your own id for the control (it is generated otherwise). */
  id?: string;
  /** `form-grid-full` or `form-grid-third` inside a FormGrid. */
  className?: string;
  children: ReactNode;
}

/** The mockup's `.field`: label, control, then hint or error, all wired together for assistive tech. */
export const Field = ({ label, hint, error, optional, labelAside, id, className, children }: IFieldProps) => {
  const generated = useId();
  const controlId = id ?? generated;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <FieldContext.Provider value={{ id: controlId, describedBy, invalid: !!error }}>
      <div className={cx('field', error && 'is-invalid', className)}>
        {label && (
          <label className="field-label" htmlFor={controlId}>
            <span>
              {label}
              {optional && <span className="field-optional"> Optional</span>}
            </span>
            {labelAside}
          </label>
        )}
        {children}
        {error ? (
          <p className="field-error" id={errorId}>
            <Icon name="alert" /> {error}
          </p>
        ) : (
          hint && (
            <p className="field-hint" id={hintId}>
              {hint}
            </p>
          )
        )}
      </div>
    </FieldContext.Provider>
  );
};

/** Six columns; fields are half width unless given `form-grid-full` or `form-grid-third`. One column under 560px. */
export const FormGrid = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cx('form-grid', className)}>{children}</div>
);
