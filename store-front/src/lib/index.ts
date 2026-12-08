// Barrel file: one import path for the shared infrastructure.
// `router` is not here on purpose: it imports every route, and routes import features that
// import this barrel. AppProviders imports it from '@/lib/router' directly.
export { apiClient, ensureCsrf, CUSTOMER_QUERY_KEY } from './apiClient';
export { applyFieldErrors, statusOf, toApiError } from './apiError';
export { cx } from './cx';
export { formatDate, formatDateRange, formatDiscount, formatMoney, percentOff, plural, timesMoney } from './format';
export { queryClient } from './queryClient';
