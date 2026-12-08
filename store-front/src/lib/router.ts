import { createRouter } from '@tanstack/react-router';
import { ErrorScreen, NotFound } from '@/features/content';
import { routeTree } from '@/routeTree.gen';
import { queryClient } from './queryClient';

// Search params: lists as repeated keys (?size=M&size=L), the way the API and people write them, rather
// than TanStack's default JSON (?size=["M","L"]). Values are still JSON-parsed, so ?sale=true is a boolean
// and ?page=2 a number; a string that would parse as something else ("123") is written quoted to survive.
const parseValue = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const stringifyValue = (value: unknown): string => {
  if (typeof value === 'string') {
    try {
      JSON.parse(value);
      return JSON.stringify(value);
    } catch {
      return value;
    }
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

const parseSearch = (searchStr: string) => {
  const params = new URLSearchParams(searchStr);
  const search: Record<string, unknown> = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key).map(parseValue);
    search[key] = values.length > 1 ? values : values[0];
  }
  return search;
};

const stringifySearch = (search: Record<string, unknown>) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null) continue;
    for (const item of Array.isArray(value) ? value : [value]) params.append(key, stringifyValue(item));
  }
  const str = params.toString();
  return str ? `?${str}` : '';
};

// routeTree.gen.ts is generated from src/routes/ by @tanstack/router-plugin
// (see vite.config.ts). Never edit it by hand.
export const router = createRouter({
  routeTree,
  context: { queryClient }, // loaders reach the query cache through this
  defaultPreload: 'intent', // start loading a route when the user hovers its link
  defaultPreloadStaleTime: 0, // TanStack Query, not the router, decides when data is stale
  scrollRestoration: true,
  parseSearch,
  stringifySearch,
  // Every route, not just the root: a product that 404s or a page that throws keeps the shop frame around it.
  defaultNotFoundComponent: NotFound,
  defaultErrorComponent: ErrorScreen,
});

// Registers our router with TanStack's types so <Link to="..."> and
// useNavigate() are type-checked against the real route paths.
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
