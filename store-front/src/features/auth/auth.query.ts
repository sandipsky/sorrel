import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { CUSTOMER_QUERY_KEY } from '@/lib';
import type { ICustomer } from '@/types';
import {
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from './auth.api';
import type { IMeResponse } from './auth.types';

/** GET /me. Shared by route guards (ensureQueryData) and components (useCustomer). */
export const customerQuery = () =>
  queryOptions({
    queryKey: CUSTOMER_QUERY_KEY,
    queryFn: getMe,
    staleTime: 5 * 60 * 1000,
  });

/** Who is signed in. `customer` is null for a guest, and undefined while the first request is in flight. */
export const useCustomer = () => {
  const query = useQuery(customerQuery());
  const customer = query.data?.customer;
  return {
    customer: customer ?? null,
    isSignedIn: !!customer,
    isLoading: query.isPending,
    query,
  };
};

/**
 * After signing in, the server has merged the guest bag into the account's (API §2.1),
 * so the bag is refetched. The guest wishlist is merged by useGuestWishlistMerge in features/wishlist.
 */
const signedIn = (queryClient: QueryClient, customer: ICustomer) => {
  queryClient.setQueryData<IMeResponse>(CUSTOMER_QUERY_KEY, { customer });
  void queryClient.invalidateQueries({ queryKey: ['cart'] });
  void queryClient.invalidateQueries({ queryKey: ['wishlist'] });
};

export const useLogin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (customer) => signedIn(queryClient, customer),
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: register,
    onSuccess: (customer) => signedIn(queryClient, customer),
  });
};

export const useResetPassword = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetPassword,
    onSuccess: (customer) => signedIn(queryClient, customer),
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.setQueryData<IMeResponse>(CUSTOMER_QUERY_KEY, {
        customer: null,
      });
      // Whatever belonged to the account must not linger in the cache
      queryClient.removeQueries({ queryKey: ['account'] });
      queryClient.removeQueries({ queryKey: ['wishlist'] });
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
};

export const useForgotPassword = () => useMutation({ mutationFn: forgotPassword });

export const useVerifyEmail = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: verifyEmail,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CUSTOMER_QUERY_KEY }),
  });
};

export const useResendVerification = () => useMutation({ mutationFn: resendVerification });
