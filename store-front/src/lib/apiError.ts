import { isAxiosError } from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { DEFAULT_ERROR_MESSAGE, NETWORK_ERROR_MESSAGE } from '@/constants';
import type { IApiError } from '@/types';

/** Any thrown value as the API's error shape. Network failures get code `network_error`. */
export const toApiError = (error: unknown): IApiError => {
  if (isAxiosError(error)) {
    const data = error.response?.data as Partial<IApiError> | undefined;
    if (data && typeof data.code === 'string') {
      return { code: data.code, message: data.message ?? error.message, fields: data.fields };
    }
    if (!error.response) return { code: 'network_error', message: NETWORK_ERROR_MESSAGE };
    return { code: `http_${error.response.status}`, message: error.message };
  }
  return { code: 'unknown', message: error instanceof Error ? error.message : DEFAULT_ERROR_MESSAGE };
};

/** The HTTP status of a failed request, if it got one. */
export const statusOf = (error: unknown) => (isAxiosError(error) ? error.response?.status : undefined);

/**
 * Shows the API's field errors on a React Hook Form form. Returns true if any field matched,
 * so the caller knows whether to show the message as a form-level alert instead.
 *
 *   applyFieldErrors(setError, toApiError(e), { 'shipping.postalCode': 'postalCode' })
 */
export const applyFieldErrors = <T extends FieldValues>(
  setError: UseFormSetError<T>,
  error: IApiError,
  rename: Record<string, Path<T>> = {},
) => {
  let matched = false;
  for (const [field, messages] of Object.entries(error.fields ?? {})) {
    const name = (rename[field] ?? field) as Path<T>;
    setError(name, { type: 'server', message: messages[0] }, { shouldFocus: !matched });
    matched = true;
  }
  return matched;
};
