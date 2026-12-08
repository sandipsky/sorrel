import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import './Options.scss';

const swatchStyle = (hex: string) => ({ '--sw': hex }) as CSSProperties;

/** A colour dot. `sm` is the 12px display-only dot on product cards. */
export const Swatch = ({ hex, size = 'md', className }: { hex: string; size?: 'sm' | 'md'; className?: string }) => (
  <span className={cx('swatch', size === 'sm' && 'sm', className)} style={swatchStyle(hex)} aria-hidden="true" />
);

export interface ISwatchOption {
  value: string;
  label: string;
  hex: string;
  disabled?: boolean;
}

export interface ISwatchGroupProps {
  /** The radios' name. */
  name: string;
  options: ISwatchOption[];
  value: string | undefined;
  onChange: (value: string) => void;
  /** The group's visible label, e.g. "Colour: Olive". Required for an accessible name. */
  legend: ReactNode;
  className?: string;
}

/** Colour choice as a radio group of swatches (`.swatch-list`). Arrow keys move between colours, as with any radios. */
export const SwatchGroup = ({ name, options, value, onChange, legend, className }: ISwatchGroupProps) => (
  <fieldset className={cx('option-set', className)}>
    <legend className="option-set-legend">{legend}</legend>
    <div className="swatch-list">
      {options.map((o) => (
        <label key={o.value} title={o.label}>
          <input
            className="visually-hidden"
            type="radio"
            name={name}
            value={o.value}
            checked={o.value === value}
            disabled={o.disabled}
            onChange={() => onChange(o.value)}
          />
          <span className="swatch" style={swatchStyle(o.hex)} />
          <span className="visually-hidden">{o.label}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

export interface ISizeOption {
  value: string;
  label?: string;
  /** Sold out: shown struck through and not selectable. */
  unavailable?: boolean;
}

export interface ISizeGroupProps {
  name: string;
  options: ISizeOption[];
  value: string | undefined;
  onChange: (value: string) => void;
  legend: ReactNode;
  size?: 'sm' | 'md';
  /** Lets a sold-out size be picked anyway, so the page can offer "Email me when it's back". */
  allowUnavailable?: boolean;
  className?: string;
}

/** Size choice as a radio group (`.size-list`). Sold-out sizes are struck through. */
export const SizeGroup = ({ name, options, value, onChange, legend, size = 'md', allowUnavailable, className }: ISizeGroupProps) => (
  <fieldset className={cx('option-set', className)}>
    <legend className="option-set-legend">{legend}</legend>
    <div className="size-list">
      {options.map((o) => (
        <label key={o.value}>
          <input
            className="visually-hidden"
            type="radio"
            name={name}
            value={o.value}
            checked={o.value === value}
            disabled={o.unavailable && !allowUnavailable}
            onChange={() => onChange(o.value)}
          />
          <span className={cx('size', size === 'sm' && 'sm', o.unavailable && 'is-unavailable')}>
            {o.label ?? o.value}
            {o.unavailable && <span className="visually-hidden">, sold out</span>}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);
