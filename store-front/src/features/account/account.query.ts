import { infiniteQueryOptions, queryOptions, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { IMeResponse } from '@/features/auth';
import { CUSTOMER_QUERY_KEY } from '@/lib';
import type { ICustomer } from '@/types';
import {
  addAddress,
  changeEmail,
  changePassword,
  deleteAccount,
  exportData,
  getAddresses,
  getOrder,
  getOrders,
  removeAddress,
  requestReturn,
  updateAddress,
  updateProfile,
} from './account.api';

// Everything here sits under ['account'], which useLogout() removes, so nothing outlives the session.
export const accountKeys = {
  all: ['account'] as const,
  orders: ['account', 'orders'] as const,
  order: (number: string) => ['account', 'orders', number] as const,
  addresses: ['account', 'addresses'] as const,
};

export const ordersQuery = () =>
  infiniteQueryOptions({
    queryKey: accountKeys.orders,
    queryFn: ({ pageParam }) => getOrders(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });

export const orderQuery = (number: string) =>
  queryOptions({ queryKey: accountKeys.order(number), queryFn: () => getOrder(number) });

export const addressesQuery = () => queryOptions({ queryKey: accountKeys.addresses, queryFn: getAddresses });

const setCustomer = (queryClient: QueryClient, customer: ICustomer) =>
  queryClient.setQueryData<IMeResponse>(CUSTOMER_QUERY_KEY, { customer });

/** Name, saved sizes, email preferences. Updates GET /me's cache with the answer. */
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (customer) => setCustomer(queryClient, customer),
  });
};

export const useChangeEmail = () => useMutation({ mutationFn: changeEmail });

export const useChangePassword = () => useMutation({ mutationFn: changePassword });

/** The address book is also on GET /me (customer.addresses), so both are refreshed. */
const useAddressMutation = <T, R>(mutationFn: (vars: T) => Promise<R>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: accountKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: CUSTOMER_QUERY_KEY });
    },
  });
};

export const useAddAddress = () => useAddressMutation(addAddress);
export const useUpdateAddress = () => useAddressMutation(updateAddress);
export const useRemoveAddress = () => useAddressMutation(removeAddress);

export const useRequestReturn = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestReturn,
    onSuccess: (_result, { number }) => {
      void queryClient.invalidateQueries({ queryKey: accountKeys.order(number) });
      void queryClient.invalidateQueries({ queryKey: accountKeys.orders, exact: true });
    },
  });
};

export const useExportData = () => useMutation({ mutationFn: exportData });

/** On success the session is gone: clear everything that belonged to the account, like signing out. */
export const useDeleteAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      queryClient.setQueryData<IMeResponse>(CUSTOMER_QUERY_KEY, { customer: null });
      queryClient.removeQueries({ queryKey: accountKeys.all });
      queryClient.removeQueries({ queryKey: ['wishlist'] });
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
};
