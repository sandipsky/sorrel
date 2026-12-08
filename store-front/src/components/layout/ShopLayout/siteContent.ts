import type { INavLink, ISocialLink } from '../layout.types';

// The parts of the site frame the API doesn't send. Everything else (header links, footer
// columns, announcement messages) comes from GET /navigation and GET /content/announcement.

export const announcementLinks: INavLink[] = [
  { label: 'Help', href: '/help' },
  { label: 'Find a store', href: '/about#stores' },
];

export const announcementAside = ['USD $', 'English'];

export const legalLinks: INavLink[] = [
  { label: 'Privacy', href: '/pages/privacy' },
  { label: 'Terms', href: '/pages/terms' },
  { label: 'Shipping', href: '/pages/shipping' },
  { label: 'Returns', href: '/pages/returns' },
];

// Placeholder profiles: swap in the brand's real accounts.
export const socialLinks: ISocialLink[] = [
  { label: 'Instagram', href: 'https://www.instagram.com/', icon: 'instagram' },
  { label: 'Pinterest', href: 'https://www.pinterest.com/', icon: 'pinterest' },
  { label: 'TikTok', href: 'https://www.tiktok.com/', icon: 'tiktok' },
];

// The mock gateway takes cards and PayPal (GET /checkout/payment-methods).
export const payMethods = ['VISA', 'MASTERCARD', 'AMEX', 'PAYPAL'];
