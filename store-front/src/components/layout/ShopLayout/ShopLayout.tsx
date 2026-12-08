import type { ReactNode } from 'react';
import { Outlet } from '@tanstack/react-router';
import { SkipLink } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import { useCartCount } from '@/features/cart';
import { useAnnouncement, useNavigation } from '@/features/content';
import { useGuestWishlistMerge, useWishlistCount } from '@/features/wishlist';
import { useUI } from '@/stores';
import { AnnouncementBar } from '../AnnouncementBar';
import { CartDrawer } from '../CartDrawer';
import { Footer } from '../Footer';
import { Header } from '../Header';
import { MobileNav } from '../MobileNav';
import { SearchPanel } from '../SearchPanel';
import { announcementAside, announcementLinks, legalLinks, payMethods, socialLinks } from './siteContent';

/**
 * The frame around every page under routes/_shop/: announcement bar, sticky header, the page,
 * the footer, and the three overlays the header opens (menu, search, bag).
 * `children` replaces the route's page: the root uses it to show the 404 inside the frame.
 */
export const ShopLayout = ({ children }: { children?: ReactNode }) => {
  const { data: navigation } = useNavigation();
  const { data: messages = [] } = useAnnouncement();
  const { isSignedIn } = useCustomer();
  const cartCount = useCartCount();
  const wishlistCount = useWishlistCount();
  const overlay = useUI((s) => s.overlay);
  const open = useUI((s) => s.open);
  const close = useUI((s) => s.close);
  useGuestWishlistMerge();

  const headerLinks = navigation?.header ?? [];

  return (
    <>
      <SkipLink />
      <AnnouncementBar messages={messages} links={announcementLinks} aside={announcementAside} />
      <Header
        links={headerLinks}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        accountHref={isSignedIn ? '/account' : '/login'}
        onOpenMenu={() => open('menu')}
        onOpenSearch={() => open('search')}
        onOpenCart={() => open('cart')}
      />
      <main id="main">
        {children ?? <Outlet />}
      </main>
      <Footer
        columns={navigation?.footer ?? []}
        legalLinks={legalLinks}
        socialLinks={socialLinks}
        payMethods={payMethods}
      />
      <MobileNav open={overlay === 'menu'} onClose={close} links={headerLinks} />
      <SearchPanel open={overlay === 'search'} onClose={close} />
      <CartDrawer open={overlay === 'cart'} onClose={close} />
    </>
  );
};
