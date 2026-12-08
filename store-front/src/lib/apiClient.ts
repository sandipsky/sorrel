import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { config } from '@/config/env';
import { DEFAULT_ERROR_MESSAGE, HTTP_ERROR_MESSAGES, HTTP_STATUS, NETWORK_ERROR_MESSAGE } from '@/constants';
import type { IApiError } from '@/types';
import { queryClient } from './queryClient';

/**
 * The single Axios instance. Only features' *.api.ts files use it.
 *
 * The API signs in with an http-only session cookie and keeps a guest's bag in another, so every
 * request goes with credentials. Writes need an X-CSRFToken header copied from the csrftoken
 * cookie (API_ENDPOINTS §1); Axios does the copying, and `ensureCsrf` makes sure the cookie exists.
 */
export const apiClient = axios.create({
  baseURL: config.api.baseUrl,
  timeout: config.api.timeout,
  // No default Content-Type: axios sets application/json for JSON bodies, and leaving it off GETs
  // keeps them "simple" requests, so the browser skips the CORS preflight.
  headers: { Accept: 'application/json' },
  // Repeatable filters go as ?size=M&size=L, the way the API reads them, not Axios's default size[]=M
  paramsSerializer: { indexes: null },
  withCredentials: true,
  withXSRFToken: true, // the API is on another origin in development; send the header there too
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
});

const hasCsrfCookie = () => /(?:^|;\s*)csrftoken=/.test(document.cookie);

let csrfRequest: Promise<unknown> | null = null;
/** GET /auth/csrf sets the cookie. Called before the first write, and again if the API says the token is stale. */
export const ensureCsrf = (force = false) => {
  if (!force && hasCsrfCookie()) return Promise.resolve();
  csrfRequest ??= apiClient.get('/auth/csrf').finally(() => (csrfRequest = null));
  return csrfRequest;
};

const isWrite = (method?: string) => !!method && !['get', 'head', 'options'].includes(method.toLowerCase());

apiClient.interceptors.request.use(async (request) => {
  if (isWrite(request.method)) await ensureCsrf();
  return request;
});

/** The key of the signed-in customer's query (features/auth). Kept here so lib needn't import a feature. */
export const CUSTOMER_QUERY_KEY = ['me'] as const;

type IRetriableConfig = InternalAxiosRequestConfig & { _csrfRetried?: boolean };

// Every failed request gets a readable `error.message`: the API's own, else one for its status.
// Forms read `code` and `fields` with `toApiError()`.
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<IApiError>) => {
    const request = error.config as IRetriableConfig | undefined;
    if (error.response) {
      const { status, data } = error.response;

      // A stale or missing CSRF cookie: fetch a fresh one and try the write once more
      if (status === HTTP_STATUS.FORBIDDEN && data?.code === 'csrf_failed' && request && !request._csrfRetried) {
        request._csrfRetried = true;
        await ensureCsrf(true);
        return apiClient(request);
      }

      error.message = data?.message ?? HTTP_ERROR_MESSAGES[status] ?? DEFAULT_ERROR_MESSAGE;

      // The session ended (expired, or signed out in another tab). A wrong password is also a 401,
      // but with code `invalid_credentials`, and must not sign anyone out.
      if (status === HTTP_STATUS.UNAUTHORIZED && data?.code === 'not_authenticated') {
        queryClient.setQueryData(CUSTOMER_QUERY_KEY, { customer: null });
      }
    } else if (error.request) {
      // The request left the browser but nothing came back: offline, DNS, CORS or a timeout
      error.message = NETWORK_ERROR_MESSAGE;
    }
    return Promise.reject(error);
  },
);
