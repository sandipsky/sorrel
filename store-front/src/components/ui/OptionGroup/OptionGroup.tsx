import { createContext, useContext, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import './OptionGroup.scss';

interface IOptionGroupContext {
  name: string;
  value: string | undefined;
  onChange: (value: string) => void;
}

const OptionGroupContext = createContext<IOptionGroupContext | null>(null);

export interface IOptionGroupProps {
  /** The radios' name. */
  name: string;
  value: string | undefined;
  onChange: (value: string) => void;
  /** Names the group: "Shipping method". */
  label: string;
  className?: string;
  children: ReactNode;
}

/** The mockup's `.option-group`: stacked radio cards for delivery and payment methods. */
export const OptionGroup = ({ name, value, onChange, label, className, children }: IOptionGroupProps) => (
  <OptionGroupContext.Provider value={{ name, value, onChange }}>
    <div className={cx('option-group', className)} role="radiogroup" aria-label={label}>
      {children}
    </div>
  </OptionGroupContext.Provider>
);

export interface IOptionCardProps {
  value: string;
  title: ReactNode;
  description?: ReactNode;
  /** At the far end: a price, or payment marks. */
  end?: ReactNode;
  disabled?: boolean;
  /** Revealed below the card while it is selected, e.g. the card number fields. */
  children?: ReactNode;
}

export const OptionCard = ({ value, title, description, end, disabled, children }: IOptionCardProps) => {
  const group = useContext(OptionGroupContext);
  if (!group) throw new Error('OptionCard must be inside an OptionGroup');
  const checked = group.value === value;
  return (
    <>
      <label className={cx('option-card', disabled && 'is-disabled')}>
        <span className="check">
          <input
            type="radio"
            name={group.name}
            value={value}
            checked={checked}
            disabled={disabled}
            onChange={() => group.onChange(value)}
          />
        </span>
        <span className="option-card-body">
          <span className="option-card-title">{title}</span>
          {description && <span className="option-card-desc">{description}</span>}
        </span>
        {end && <span className="option-card-end">{end}</span>}
      </label>
      {children && checked && <div className="option-card-panel">{children}</div>}
    </>
  );
};
