import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { HrefLink } from '../HrefLink';
import './Progress.scss';

export interface IProgressProps {
  value: number;
  max: number;
  /** Accent once the goal is reached, e.g. free shipping unlocked. */
  tone?: 'default' | 'accent';
  label: string;
  className?: string;
}

/** The mockup's `.progress`: a thin bar. */
export const Progress = ({ value, max, tone = 'default', label, className }: IProgressProps) => {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div
      className={cx('progress', tone === 'accent' && 'accent', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      aria-label={label}
    >
      <div className="progress-bar" style={{ '--p': `${pct}%` } as CSSProperties} />
    </div>
  );
};

export interface IStep {
  label: string;
  /** Done steps may link back. */
  href?: string;
}

/** The mockup's `.steps`: checkout progress. Steps before `current` are done. */
export const Steps = ({ steps, current, className }: { steps: IStep[]; current: number; className?: string }) => (
  <ol className={cx('steps', className)} aria-label="Checkout progress">
    {steps.map((step, i) => {
      const state = i < current ? 'is-done' : i === current ? 'is-current' : undefined;
      return (
        <li key={step.label} className={state} aria-current={i === current ? 'step' : undefined}>
          <span className="steps-label">
            <span className="steps-num">{i + 1}</span>
            {step.href && i < current ? (
              <HrefLink className="steps-text" href={step.href}>
                {step.label}
              </HrefLink>
            ) : (
              <span className="steps-text">{step.label}</span>
            )}
            {i < current && <span className="visually-hidden"> (done)</span>}
          </span>
        </li>
      );
    })}
  </ol>
);

export interface ITrackerStep {
  label: string;
  detail?: ReactNode;
  state: 'done' | 'current' | 'todo';
}

/** The mockup's `.tracker`: order progress, four stops across (stacked on phones). */
export const OrderTracker = ({ steps, className }: { steps: ITrackerStep[]; className?: string }) => (
  <ol className={cx('tracker', className)}>
    {steps.map((step) => (
      <li
        key={step.label}
        className={step.state === 'done' ? 'is-done' : step.state === 'current' ? 'is-current' : undefined}
        aria-current={step.state === 'current' ? 'step' : undefined}
      >
        <strong>{step.label}</strong>
        {step.detail && <span>{step.detail}</span>}
      </li>
    ))}
  </ol>
);
