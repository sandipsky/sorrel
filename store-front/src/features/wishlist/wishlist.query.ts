import { useEffect, useRef } from 'react';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCustomer } from '@/features/auth';
import { toApiError } from '@/lib';
import { toast } from '@/stores';
import type { IProductSummary } from '@/types';
import { getWishlist, mergeWishlist, removeFromWishlist, saveToWishlist } from './wishlist.api';
import { useGuestWishlist } from './wishlist.store';

export const wishlistKeys = { all: ['wishlist'] as const };

export const wishlistQuery = () => queryOptions({ queryKey: wishlistKeys.all, queryFn: getWishlist });

/**
 * The wishlist, whoever is looking: the device's list for a guest, the account's once signed in.
 * The same { items, has, toggle, count } either way, so components never need to know which.
 */
export const useWishlist = () => {
  const queryClient = useQueryClient();
  const { isSignedIn } = useCustomer();
  const guest = useGuestWishlist();
  const server = useQuery({ ...wishlistQuery(), enabled: isSignedIn });

  const setList = (items: IProductSummary[]) => queryClient.setQueryData(wishlistKeys.all, items);

  const toggleOnServer = useMutation({
    mutationFn: ({ product, save }: { product: IProductSummary; save: boolean }) =>
      save ? saveToWishlist(product.slug) : removeFromWishlist(product.slug),
    onMutate: async ({ product, save }) => {
      await queryClient.cancelQueries({ queryKey: wishlistKeys.all });
      const previous = queryClient.getQueryData<IProductSummary[]>(wishlistKeys.all) ?? [];
      setList(save ? [product, ...previous] : previous.filter((p) => p.slug !== product.slug));
      return { previous };
    },
    onSuccess: setList,
    onError: (error, _vars, context) => {
      if (context) setList(context.previous);
      toast(toApiError(error).message);
    },
  });

  const items = isSignedIn ? (server.data ?? []) : guest.items;
  const has = (slug: string) => items.some((p) => p.slug === slug);

  /** Saves or unsaves; returns true if the product is now saved. */
  const toggle = (product: IProductSummary) => {
    const save = !has(product.slug);
    if (isSignedIn) toggleOnServer.mutate({ product, save });
    else if (save) guest.add(product);
    else guest.remove(product.slug);
    return save;
  };

  /** Explicit save / unsave, for callers that may run after the list has changed (an Undo in a toast). */
  const save = (product: IProductSummary) => {
    if (isSignedIn) toggleOnServer.mutate({ product, save: true });
    else guest.add(product);
  };
  const unsave = (product: IProductSummary) => {
    if (isSignedIn) toggleOnServer.mutate({ product, save: false });
    else guest.remove(product.slug);
  };

  return {
    items,
    has,
    toggle,
    save,
    unsave,
    count: items.length,
    isLoading: isSignedIn && server.isPending,
  };
};

/** The header's wishlist count. */
export const useWishlistCount = () => useWishlist().count;

/**
 * Mounted once, in the shop layout. When a guest with saved items signs in, sends their list to
 * the account (POST /me/wishlist/merge) and empties the device's copy.
 */
export const useGuestWishlistMerge = () => {
  const queryClient = useQueryClient();
  const { isSignedIn } = useCustomer();
  const guestItems = useGuestWishlist((s) => s.items);
  const clear = useGuestWishlist((s) => s.clear);
  const merging = useRef(false);

  useEffect(() => {
    if (!isSignedIn || guestItems.length === 0 || merging.current) return;
    merging.current = true;
    mergeWishlist(guestItems.map((p) => p.slug))
      .then((items) => {
        queryClient.setQueryData(wishlistKeys.all, items);
        clear();
      })
      .catch(() => {
        // Keep the device's list; the next sign-in tries again
      })
      .finally(() => (merging.current = false));
  }, [isSignedIn, guestItems, clear, queryClient]);
};
