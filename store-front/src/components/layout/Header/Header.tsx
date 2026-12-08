import { HrefLink, IconButton, Logo } from '@/components/ui';
import type { INavLink } from '../layout.types';
import './Header.scss';

const items = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

export interface IHeaderProps {
  /** The main links, from GET /navigation. Shown from 1025px up; the burger menu takes over below. */
  links: INavLink[];
  cartCount?: number;
  wishlistCount?: number;
  /** /account when signed in, /login otherwise. */
  accountHref?: string;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenCart?: () => void;
}

/** The sticky site header: logo left, links centred, tools right. No dropdowns. */
export const Header = ({
  links,
  cartCount = 0,
  wishlistCount = 0,
  accountHref = '/login',
  onOpenMenu,
  onOpenSearch,
  onOpenCart,
}: IHeaderProps) => (
  <header className="header">
    <div className="container header-inner">
      <div className="header-left">
        <IconButton
          className="header-burger show-tablet"
          icon="menu"
          label="Open menu"
          aria-haspopup="dialog"
          onClick={onOpenMenu}
        />
        <Logo className="header-logo" href="/" />
      </div>

      <nav className="header-nav hide-tablet" aria-label="Main">
        <ul>
          {links.map((link) => (
            <li key={link.href}>
              {/* exact: "Shop" shouldn't stay underlined on /shop/women. The router sets aria-current="page", which the CSS underlines. */}
              <HrefLink className="header-link" href={link.href} activeOptions={{ exact: true }}>
                {link.label}
              </HrefLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="header-tools">
        <IconButton icon="search" label="Search" aria-haspopup="dialog" onClick={onOpenSearch} />
        <IconButton className="hide-mobile" icon="user" label="Account" href={accountHref} />
        <IconButton
          className="hide-mobile"
          icon="heart"
          label={wishlistCount ? `Wishlist, ${items(wishlistCount)}` : 'Wishlist'}
          count={wishlistCount}
          href="/wishlist"
        />
        <IconButton
          icon="bag"
          label={cartCount ? `Open bag, ${items(cartCount)}` : 'Open bag'}
          count={cartCount}
          aria-haspopup="dialog"
          onClick={onOpenCart}
        />
      </div>
    </div>
  </header>
);
