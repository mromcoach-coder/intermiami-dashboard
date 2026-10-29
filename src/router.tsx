import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { NotFoundScreen, RecoveryScreen } from "./components/RecoveryScreen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Any route without its own boundary gets the recovery / not-found screens.
    defaultErrorComponent: RecoveryScreen,
    defaultNotFoundComponent: () => <NotFoundScreen />,
  });

  return router;
};

