export const HTTP_ERROR_MESSAGES: Record<number, string> = {
  400: 'The request was invalid or malformed.',
  401: 'Authentication is required. Please sign in.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  408: 'The request timed out. Please try again.',
  409: 'A conflict occurred with the current state of the resource.',
  422: 'The request data failed validation.',
  429: 'Too many requests. Please slow down and try again.',
  500: 'An internal server error occurred. Please try again later.',
  502: 'A gateway error occurred. Please try again later.',
  503: 'The service is temporarily unavailable. Please try again later.',
  504: 'The gateway timed out. Please try again later.',
};

export const DEFAULT_ERROR_MESSAGE = 'An unexpected error occurred.';
export const NETWORK_ERROR_MESSAGE = 'Network error. Please check your connection.';
