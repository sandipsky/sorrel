import { cx } from '@/lib/cx';
import { HrefLink } from '../HrefLink';
import './Breadcrumb.scss';

export interface IBreadcrumbItem {
  label: string;
  /** Leave out on the last item: it is the current page. */
  href?: string;
}

/** The mockup's `.breadcrumb`. Also emits BreadcrumbList structured data for search engines. */
export const Breadcrumb = ({ items, className }: { items: IBreadcrumbItem[]; className?: string }) => {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.label,
      ...(item.href ? { item: new URL(item.href, window.location.origin).href } : {}),
    })),
  };
  return (
    <nav className={cx('breadcrumb', className)} aria-label="Breadcrumb">
      <ol>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`}>
            {item.href && i < items.length - 1 ? (
              <HrefLink href={item.href}>{item.label}</HrefLink>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </nav>
  );
};
