import axios, { type AxiosError } from 'axios';
import { config } from '@/config/env';
import { DEFAULT_ERROR_MESSAGE, HTTP_ERROR_MESSAGES, HTTP_STATUS, NETWORK_ERROR_MESSAGE } from '@/constants';
import { useAuthStore } from '@/features/auth/auth.store';
import type { IResponseError } from '@/types/apiResponse.types';

export const apiClient = axios.create({
  baseURL: config.api.baseUrl,
  timeout: config.api.timeout,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach the bearer token (when logged in) to every call.
apiClient.interceptors.request.use((requestConfig) => {
  const token = useAuthStore.getState().token;
  if (token) {
    requestConfig.headers.Authorization = `Bearer ${token}`;
  }
  return requestConfig;
});

// Response interceptor: give every failed request a readable `error.message`,
// so components can show it directly. It also logs out on 401.
// Keep this status in sync with `requireAuth` in mock-server/server.js.
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<IResponseError>) => {
    if (error.response) {
      const { status, data } = error.response;
      // Prefer the backend's message (body shape: IResponseError in src/types),
      // then our own message for this status code.
      error.message = data?.message ?? HTTP_ERROR_MESSAGES[status] ?? DEFAULT_ERROR_MESSAGE;

      // A wrong password on /auth/login is also a 401, but there is no token yet,
      // so skip the logout (its page reload would hide the error message).
      if (status === HTTP_STATUS.UNAUTHORIZED && useAuthStore.getState().token) {
        useAuthStore.getState().logout();
      }
    } else if (error.request) {
      // Request left the browser but no response came back (offline, DNS, CORS, timeout).
      error.message = NETWORK_ERROR_MESSAGE;
    }

    return Promise.reject(error);
  },
);
