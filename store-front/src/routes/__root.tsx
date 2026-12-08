import type { QueryClient } from '@tanstack/react-query';
import { Outlet, createRootRouteWithContext } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import { ShopLayout } from '@/components/layout';
import { Toaster } from '@/components/ui';
import { ErrorScreen, NotFound } from '@/features/content';

export interface IRouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<IRouterContext>()({
  component: RootComponent,
  // A URL that matches no route: the 404, inside the shop's header and footer.
  notFoundComponent: () => (
    <ShopLayout>
      <NotFound />
    </ShopLayout>
  ),
  errorComponent: ErrorScreen,
});

function RootComponent() {
  return (
    <>
      <Outlet />
      <Toaster />
      {/* Devtools render nothing in production builds */}
      <TanStackRouterDevtools position="bottom-right" />
    </>
  );
}
