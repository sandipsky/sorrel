import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import './Accordion.scss';

/** The mockup's `.accordion`: a stack of native <details>, so it works with keyboard and without JavaScript. */
export const Accordion = ({ size = 'md', className, children }: { size?: 'md' | 'lg'; className?: string; children: ReactNode }) => (
  <div className={cx('accordion', size === 'lg' && 'lg', className)}>{children}</div>
);

export interface IAccordionItemProps {
  title: ReactNode;
  defaultOpen?: boolean;
  /** Lets a link (/help#returns) open and scroll to it. */
  id?: string;
  className?: string;
  children: ReactNode;
}

export const AccordionItem = ({ title, defaultOpen, id, className, children }: IAccordionItemProps) => (
  <details className={cx('accordion-item', className)} open={defaultOpen} id={id}>
    <summary>
      {title}
      <span className="accordion-icon" aria-hidden="true" />
    </summary>
    <div className="accordion-panel">{children}</div>
  </details>
);
