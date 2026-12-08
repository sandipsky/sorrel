import type { IBadgeTone } from '@/components/ui';
import { percentOff } from '@/lib';
import type { IProductSummary } from '@/types';

/** CARD-02: the API picks one badge per card; this is how each looks. */
export const productBadge = (p: Pick<IProductSummary, 'badge' | 'price' | 'compareAtPrice'>): { tone: IBadgeTone; text: string } | null => {
  switch (p.badge) {
    case 'sale':
      return p.compareAtPrice
        ? { tone: 'sale', text: `−${percentOff(p.price, p.compareAtPrice)}%` }
        : { tone: 'sale', text: 'Sale' };
    case 'sold_out':
      return { tone: 'muted', text: 'Sold out' };
    case 'bestseller':
      return { tone: 'dark', text: 'Bestseller' };
    case 'low_stock':
      return { tone: 'default', text: 'Low stock' };
    case 'new':
      return { tone: 'default', text: 'New' };
    default:
      return null;
  }
};
