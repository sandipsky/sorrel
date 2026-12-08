import type { INavColumn, INavLink, ISocialLink } from '../layout.types';

// TEMPORARY. The mockup's site-frame copy, with links rewritten to the URLs in REQUIREMENTS §4.
// Replace each export with its query once features/content exists:
//   headerLinks, footerColumns, legalLinks → navigationQuery()   GET /navigation
//   announcement                           → announcementQuery() GET /content/announcement
//   payMethods                             → storeConfigQuery()  GET /config (or GET /checkout/payment-methods)
// Links whose page isn't built yet land on the not-found screen.

export const announcement = {
  messages: [
    'Free standard shipping on orders over $150',
    'Free repairs for life on everything we make',
    'Free 30-day returns, always',
  ],
  links: [
    { label: 'Help', href: '/help' },
    { label: 'Find a store', href: '/about#stores' },
  ],
  aside: ['USD $', 'English'],
};

export const headerLinks: INavLink[] = [
  { label: 'Shop', href: '/shop' },
  { label: 'Women', href: '/shop/women' },
  { label: 'Men', href: '/shop/men' },
  // Accessories spans departments, and §4 has no URL for that; this follows the mock API's navigation.
  { label: 'Accessories', href: '/shop?category=accessories' },
  { label: 'Our story', href: '/about' },
];

export const footerColumns: INavColumn[] = [
  {
    title: 'Shop',
    links: [
      { label: 'Women', href: '/shop/women' },
      { label: 'Men', href: '/shop/men' },
      { label: 'Accessories', href: '/shop?category=accessories' },
      { label: 'New arrivals', href: '/shop?sort=newest' },
      { label: 'Sale', href: '/shop/sale' },
      { label: 'Gift cards', href: '/help#gift-cards' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Contact us', href: '/help' },
      { label: 'Shipping', href: '/help#shipping' },
      { label: 'Returns & exchanges', href: '/help#returns' },
      { label: 'Size guide', href: '/help#sizing' },
      { label: 'Track an order', href: '/account/orders' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Our story', href: '/about' },
      { label: 'Materials', href: '/about#materials' },
      { label: 'Repairs for life', href: '/about#repairs' },
    ],
  },
];

export const legalLinks: INavLink[] = [
  { label: 'Privacy', href: '/legal/privacy' },
  { label: 'Terms', href: '/legal/terms' },
  { label: 'Cookies', href: '/legal/cookies' },
  { label: 'Accessibility', href: '/legal/accessibility' },
];

// Placeholder profiles: swap in the brand's real accounts.
export const socialLinks: ISocialLink[] = [
  { label: 'Instagram', href: 'https://www.instagram.com/', icon: 'instagram' },
  { label: 'Pinterest', href: 'https://www.pinterest.com/', icon: 'pinterest' },
  { label: 'TikTok', href: 'https://www.tiktok.com/', icon: 'tiktok' },
];

export const payMethods = ['VISA', 'MASTERCARD', 'AMEX', 'PAYPAL', 'APPLE PAY', 'GOOGLE PAY'];
