import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import './Tabs.scss';

export interface ITabItem<T extends string> {
  value: T;
  label: ReactNode;
}

export interface ITabsProps<T extends string> {
  items: ITabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the tab list. */
  label: string;
  /** Prefix for the tab and panel ids; pair panels with tabPanelProps(idPrefix, value). */
  idPrefix: string;
  variant?: 'line' | 'bare';
  className?: string;
}

/**
 * The mockup's `.tabs`: a tab list following the ARIA pattern — arrow keys, Home and End move
 * between tabs and select them; only the selected tab is in the Tab order. Render the panels yourself.
 */
export const Tabs = <T extends string>({
  items,
  value,
  onChange,
  label,
  idPrefix,
  variant = 'line',
  className,
}: ITabsProps<T>) => {
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent) => {
    const i = items.findIndex((t) => t.value === value);
    const next =
      e.key === 'ArrowRight'
        ? (i + 1) % items.length
        : e.key === 'ArrowLeft'
          ? (i - 1 + items.length) % items.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(items[next].value);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      className={cx('tabs', variant === 'bare' && 'bare', className)}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {items.map((t) => {
        const selected = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            className="tab"
            id={`${idPrefix}-tab-${t.value}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${t.value}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.value)}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
};
