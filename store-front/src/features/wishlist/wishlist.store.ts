import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/constants';
import type { IProductSummary } from '@/types';

interface IGuestWishlistState {
  /** Card snapshots, newest first. The API has no "cards for these slugs" call, so a guest's prices can be out of date (STRUCTURE §9). */
  items: IProductSummary[];
  add: (product: IProductSummary) => void;
  remove: (slug: string) => void;
  clear: () => void;
}

/** A guest's wishlist, kept on the device and merged into the account on sign-in (WISH-02). */
export const useGuestWishlist = create<IGuestWishlistState>()(
  persist(
    (set) => ({
      items: [],
      add: (product) =>
        set((s) => ({
          items: [product, ...s.items.filter((p) => p.slug !== product.slug)],
        })),
      remove: (slug) => set((s) => ({ items: s.items.filter((p) => p.slug !== slug) })),
      clear: () => set({ items: [] }),
    }),
    { name: STORAGE_KEYS.guestWishlist },
  ),
);
