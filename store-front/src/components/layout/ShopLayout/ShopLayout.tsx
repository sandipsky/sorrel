import { Outlet } from '@tanstack/react-router';
import { SkipLink } from '@/components/ui';
import { AnnouncementBar } from '../AnnouncementBar';
import { Footer } from '../Footer';
import { Header } from '../Header';
import {
  announcement,
  footerColumns,
  headerLinks,
  legalLinks,
  payMethods,
  socialLinks,
} from './placeholderContent';

/**
 * The frame around every page under routes/_shop/: announcement bar, sticky header,
 * the page itself, and the footer.
 *
 * Still to come (STOREFRONT_STRUCTURE §5): MobileNav, SearchPanel and CartDrawer —
 * wire them to the header's onOpenMenu / onOpenSearch / onOpenCart — and the
 * bag and wishlist counts from useCart() and useWishlist().
 */
export const ShopLayout = () => (
  <>
    <SkipLink />
    <AnnouncementBar messages={announcement.messages} links={announcement.links} aside={announcement.aside} />
    <Header links={headerLinks} />
    <main id="main">
      <Outlet />
    </main>
    <Footer columns={footerColumns} legalLinks={legalLinks} socialLinks={socialLinks} payMethods={payMethods} />
  </>
);
