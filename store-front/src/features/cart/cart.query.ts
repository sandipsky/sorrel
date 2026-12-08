import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toApiError } from '@/lib';
import { openCart, toast } from '@/stores';
import type { ICart } from '@/types';
import { addLine, applyPromo, getCart, removeLine, removePromo, updateLine, updateNotes } from './cart.api';

export const cartKeys = { all: ['cart'] as const };

/** The bag lives on the server (plan §6.1). staleTime 0: it may have changed in another tab. */
export const cartQuery = () => queryOptions({ queryKey: cartKeys.all, queryFn: getCart, staleTime: 0 });

/**
 * Just "Add to bag", without subscribing to the bag: for product cards, where two dozen
 * observers of a staleTime-0 query would refetch it on every "Load more".
 * Opens the drawer on success; errors (sold out, too many) arrive as a toast.
 */
export const useAddToCart = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addLine,
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKeys.all, cart);
      openCart();
    },
    onError: (error) => toast(toApiError(error).message),
  });
};

/** The number on the header's bag icon. */
export const useCartCount = () => useQuery({ ...cartQuery(), select: (cart) => cart.totals.itemCount }).data ?? 0;

/**
 * The bag and everything that changes it. Each mutation puts the server's answer in the cache,
 * so totals always come from the server (CART-07). Quantity changes and removals show at once
 * and roll back if the server refuses.
 */
export const useCart = () => {
  const queryClient = useQueryClient();
  const query = useQuery(cartQuery());

  const setCart = (cart: ICart) => queryClient.setQueryData(cartKeys.all, cart);

  /** Applies a local change straight away; returns the previous bag for rollback. */
  const optimistic = async (change: (cart: ICart) => ICart) => {
    await queryClient.cancelQueries({ queryKey: cartKeys.all });
    const previous = queryClient.getQueryData<ICart>(cartKeys.all);
    if (previous) setCart(change(previous));
    return { previous };
  };
  const rollback = (error: unknown, _vars: unknown, context?: { previous?: ICart }) => {
    if (context?.previous) setCart(context.previous);
    toast(toApiError(error).message);
  };

  /** Adds to the bag and opens the drawer. Errors (sold out, too many) arrive as a toast. */
  const add = useAddToCart();

  const update = useMutation({
    mutationFn: updateLine,
    onMutate: ({ lineId, quantity }) =>
      optimistic((cart) => ({
        ...cart,
        lines: cart.lines.map((l) =>
          l.id === lineId && quantity
            ? {
                ...l,
                quantity,
                lineTotal: {
                  ...l.unitPrice,
                  amount: l.unitPrice.amount * quantity,
                },
              }
            : l,
        ),
      })),
    onSuccess: setCart,
    onError: rollback,
  });

  const remove = useMutation({
    mutationFn: removeLine,
    onMutate: (lineId) =>
      optimistic((cart) => ({
        ...cart,
        lines: cart.lines.filter((l) => l.id !== lineId),
      })),
    onSuccess: setCart,
    onError: rollback,
  });

  // Promo errors are shown inline by PromoCode, so no toast here
  const promo = useMutation({ mutationFn: applyPromo, onSuccess: setCart });
  const clearPromo = useMutation({
    mutationFn: removePromo,
    onSuccess: setCart,
  });
  const notes = useMutation({ mutationFn: updateNotes, onSuccess: setCart });

  return {
    cart: query.data,
    query,
    add,
    update,
    remove,
    applyPromo: promo,
    removePromo: clearPromo,
    updateNotes: notes,
  };
};
