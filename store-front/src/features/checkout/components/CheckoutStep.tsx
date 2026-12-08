import type { ReactNode } from 'react';
import { cx } from '@/lib';

export interface ICheckoutStepProps {
  index: number;
  title: string;
  state: 'upcoming' | 'current' | 'done';
  /** The one-line summary shown once the step is done. */
  summary?: ReactNode;
  onEdit?: () => void;
  children: ReactNode;
}

/** The mockup's `.co-step`: open while current, collapsed to a summary with "Edit" once done. */
export const CheckoutStep = ({ index, title, state, summary, onEdit, children }: ICheckoutStepProps) => {
  const headingId = `co-step-${index}`;
  return (
    <section
      className={cx('co-step', state === 'current' && 'is-current', state === 'done' && 'is-done')}
      aria-labelledby={headingId}
    >
      <header className="co-step-head">
        <span className="co-step-num" aria-hidden="true">
          {index}
        </span>
        <h2 className="h3" id={headingId}>
          {title}
          {state === 'done' && <span className="visually-hidden"> (done)</span>}
        </h2>
        {state === 'done' && onEdit && (
          <button type="button" className="link small" onClick={onEdit}>
            Edit<span className="visually-hidden"> {title.toLowerCase()}</span>
          </button>
        )}
      </header>
      {state === 'done' && summary && <div className="co-step-done">{summary}</div>}
      {state === 'current' && <div className="co-step-body">{children}</div>}
    </section>
  );
};
