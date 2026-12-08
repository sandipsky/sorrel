import type { IMoney } from '@/types';

export interface INavLink {
  label: string;
  /** An app path ("/shop?department=women") or a full URL. */
  href: string;
}

/** GET /navigation */
export interface INavigation {
  header: INavLink[];
  footer: { title: string; links: INavLink[] }[];
}

/** GET /pages/{slug}: story, help, shipping, returns, privacy, terms. `body` is trusted HTML from the CMS. */
export interface IContentPage {
  slug: string;
  title: string;
  body: string;
  seo: { title: string; description: string };
}

/** GET /config: what the header, bag and checkout need to know about the shop. */
export interface IStoreConfig {
  currency: string;
  freeShippingThreshold: IMoney;
  /** ISO codes the shop delivers to. */
  countries: string[];
  maxPerLine: number;
  lowStockAt: number;
  payment: { provider: string; publishableKey: string };
}
