/**
 * The app's router: file routes from src/web/app, with groups "(x)", params
 * "[id]" and nested _layout files. <Stack>/<Tabs> layouts take screen options
 * and draw the header; router.push/replace/back, <Link>, <Redirect> and the
 * hooks keep expo-router's names so the data code reads the same. The address
 * bar holds the route; history entries carry an index so the header's back
 * arrow knows when there is somewhere to go back to.
 *
 * Split for Fast Refresh: routing.ts holds the state and hooks, RouterViews.tsx
 * the components (a file must export only components to hot-swap).
 */
export {
  matchPath,
  resolveHref,
  router,
  useCleanPath,
  useFocusEffect,
  useGlobalSearchParams,
  useLocalSearchParams,
  useLocationState,
  useNavigation,
  usePathname,
  useRootNavigationState,
  useRouter,
  useSegments,
  webRoutes,
  type ScreenOptions,
} from "./routing";
export { ErrorBoundary, ExpoRouterRoot, Link, Loading, Redirect, Screen, Slot, Stack, Tabs } from "./RouterViews";
