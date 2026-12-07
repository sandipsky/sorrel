// Barrel file: one import path for the shared infrastructure.
// `apiClient` is listed first on purpose - it must be initialised before the
// router pulls in the feature modules that use it.
export { apiClient } from './apiClient';
export { queryClient } from './queryClient';
export { router } from './router';
