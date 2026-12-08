// API_ENDPOINTS §2.7 — the signed-in customer's account. Every call needs the session cookie.
import { apiClient } from '@/lib';
import type { IAddress, ICursorPage, ICustomer, IOrder } from '@/types';
import type { IChangeEmailBody, IChangePasswordBody, IProfileBody, IReturnBody, IReturnResult } from './account.types';

export const ORDERS_PAGE_SIZE = 10;

export const updateProfile = async (body: IProfileBody) => (await apiClient.patch<ICustomer>('/me', body)).data;

/** Sends a confirmation link to the new address; the email changes once it's followed. */
export const changeEmail = async (body: IChangeEmailBody) => {
  await apiClient.post('/me/email', body);
};

/** Signs out every other session. */
export const changePassword = async (body: IChangePasswordBody) => {
  await apiClient.post('/me/password', body);
};

export const getAddresses = async () => (await apiClient.get<{ results: IAddress[] }>('/me/addresses')).data.results;

export const addAddress = async (address: IAddress) => (await apiClient.post<IAddress>('/me/addresses', address)).data;

export const updateAddress = async ({ id, ...address }: Partial<IAddress> & { id: string }) =>
  (await apiClient.patch<IAddress>(`/me/addresses/${id}`, address)).data;

export const removeAddress = async (id: string) => {
  await apiClient.delete(`/me/addresses/${id}`);
};

export const getOrders = async (cursor?: string | null) =>
  (
    await apiClient.get<ICursorPage<IOrder>>('/me/orders', {
      params: { cursor: cursor ?? undefined, limit: ORDERS_PAGE_SIZE },
    })
  ).data;

export const getOrder = async (number: string) => (await apiClient.get<IOrder>(`/me/orders/${number}`)).data;

export const requestReturn = async ({ number, ...body }: IReturnBody & { number: string }) =>
  (await apiClient.post<IReturnResult>(`/me/orders/${number}/return`, body)).data;

/** Emails the customer a copy of their data. */
export const exportData = async () => (await apiClient.post<{ message: string }>('/me/export')).data;

/** Deletes the account and ends the session. Orders are kept, without the name. */
export const deleteAccount = async (password: string) => {
  await apiClient.delete('/me', { data: { password } });
};
