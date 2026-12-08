import type { IconName } from '@/components/ui';

/** A link as GET /navigation sends it: a label, and an app path ("/shop/women") or a full URL. */
export interface INavLink {
  label: string;
  href: string;
}

/** One titled column of footer links. */
export interface INavColumn {
  title: string;
  links: INavLink[];
}

export interface ISocialLink extends INavLink {
  icon: IconName;
}
