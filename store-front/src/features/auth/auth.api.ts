// API_ENDPOINTS §2.1 — session and sign-in. The session is an http-only cookie: nothing here stores a token.
import { apiClient } from '@/lib';
import type { ICustomer } from '@/types';
import type { ILoginBody, IMeResponse, IRegisterBody, IResetPasswordBody } from './auth.types';

export const getMe = async () => (await apiClient.get<IMeResponse>('/me')).data;

export const login = async (body: ILoginBody) => (await apiClient.post<ICustomer>('/auth/login', body)).data;

export const register = async (body: IRegisterBody) => (await apiClient.post<ICustomer>('/auth/register', body)).data;

export const logout = async () => {
  await apiClient.post('/auth/logout');
};

/** Always succeeds, whether or not the address has an account. */
export const forgotPassword = async (email: string) => {
  await apiClient.post('/auth/forgot-password', { email });
};

/** Sets the password and signs in. 422 token_invalid when the link is wrong or expired. */
export const resetPassword = async (body: IResetPasswordBody) =>
  (await apiClient.post<ICustomer>('/auth/reset-password', body)).data;

export const verifyEmail = async (token: string) =>
  (await apiClient.post<ICustomer>('/auth/verify-email', { token })).data;

export const resendVerification = async () => {
  await apiClient.post('/auth/resend-verification');
};
