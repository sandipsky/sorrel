import { Drawer, HrefLink, Icon, Logo } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import { categoryLabel, useCategories } from '@/features/catalog';
import type { INavLink } from '../layout.types';
import './MobileNav.scss';

export interface IMobileNavProps {
  open: boolean;
  onClose: () => void;
  /** The header's links from GET /navigation. Women and Men open into their categories. */
  links: INavLink[];
}

type IShopDepartment = 'women' | 'men';

const DEPARTMENT_LINK = /^\/shop(?:\?department=|\/)(women|men)$/;

/** The menu below 1025px: a drawer from the left. */
export const MobileNav = ({ open, onClose, links }: IMobileNavProps) => {
  const { data: categories = [] } = useCategories();
  const { customer } = useCustomer();

  const group = (label: string, department: IShopDepartment) => (
    <details key={department}>
      <summary>
        {label}
        <Icon name="chevron-right" />
      </summary>
      <div className="mnav-sub">
        <HrefLink href={`/shop/${department}?sort=newest`} onClick={onClose}>
          New arrivals
        </HrefLink>
        {categories
          .filter((c) => c.departments.includes(department))
          .map((c) => (
            <HrefLink key={c.slug} href={`/shop/${department}/${c.slug}`} onClick={onClose}>
              {categoryLabel(c, department)}
            </HrefLink>
          ))}
        <HrefLink href={`/shop/${department}`} onClick={onClose}>
          View all
        </HrefLink>
      </div>
    </details>
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      side="left"
      title="Menu"
      closeLabel="Close menu"
      head={<Logo href="/" onClick={onClose} />}
      className="mnav"
      footer={
        <div className="mnav-foot">
          {customer ? (
            <HrefLink href="/account" onClick={onClose}>
              <Icon name="user" /> {customer.firstName ? `${customer.firstName}’s account` : 'Your account'}
            </HrefLink>
          ) : (
            <HrefLink href="/login" onClick={onClose}>
              <Icon name="user" /> Sign in or create account
            </HrefLink>
          )}
          <HrefLink href="/wishlist" onClick={onClose}>
            <Icon name="heart" /> Wishlist
          </HrefLink>
          <HrefLink href="/help" onClick={onClose}>
            <Icon name="chat" /> Help &amp; contact
          </HrefLink>
          <HrefLink href="/about" onClick={onClose}>
            <Icon name="pin" /> Find a store
          </HrefLink>
        </div>
      }
    >
      <nav className="mnav-list" aria-label="Mobile">
        {links.map((link) => {
          const department = DEPARTMENT_LINK.exec(link.href)?.[1] as IShopDepartment | undefined;
          return department ? (
            group(link.label, department)
          ) : (
            <HrefLink key={link.href} href={link.href} onClick={onClose}>
              {link.label}
            </HrefLink>
          );
        })}
      </nav>
    </Drawer>
  );
};
