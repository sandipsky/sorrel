import type { ReactNode } from 'react';
import { Breadcrumb, type IBreadcrumbItem } from '@/components/ui';
import { cx } from '@/lib';
import './PageHead.scss';

export interface IPageHeadProps {
  title: ReactNode;
  /** A small number beside the title: the result count on a listing. */
  count?: number;
  description?: ReactNode;
  crumbs?: IBreadcrumbItem[];
  /** On the right of the title row: a sort control, a button. */
  aside?: ReactNode;
  className?: string;
}

/** The mockup's `.page-head`: breadcrumb, h1 and a line of description. Listing, account and content pages. */
export const PageHead = ({ title, count, description, crumbs, aside, className }: IPageHeadProps) => (
  <header className={cx('page-head', className)}>
    {crumbs && <Breadcrumb items={crumbs} />}
    <div className="page-head-row">
      <div>
        <h1 className="display-l page-head-title">
          {title}
          {count !== undefined && <sup className="num">{count}</sup>}
        </h1>
        {description && <p className="page-head-desc mt-3">{description}</p>}
      </div>
      {aside}
    </div>
  </header>
);
