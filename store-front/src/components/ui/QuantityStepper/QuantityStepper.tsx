import { cx } from '@/lib/cx';
import { Icon } from '../Icon';
import './QuantityStepper.scss';

export interface IQuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  size?: 'sm' | 'md';
  /** Names the group: "Quantity for Waxed Field Jacket". */
  label?: string;
  disabled?: boolean;
  className?: string;
}

/** The mockup's `.qty`: − value +. The value is read-only; the buttons change it. */
export const QuantityStepper = ({
  value,
  min = 1,
  max = 10,
  onChange,
  size = 'md',
  label = 'Quantity',
  disabled,
  className,
}: IQuantityStepperProps) => (
  <div className={cx('qty', size === 'sm' && 'sm', className)} role="group" aria-label={label}>
    <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
      <Icon name="minus" />
    </button>
    <input type="text" inputMode="numeric" value={value} aria-label="Quantity" readOnly />
    <button type="button" aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
      <Icon name="plus" />
    </button>
  </div>
);
