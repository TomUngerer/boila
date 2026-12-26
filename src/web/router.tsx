/**
 * The app's router: file routes from src/web/app, with groups "(x)", params
 * "[id]" and nested _layout files. <Stack>/<Tabs> layouts take screen options
 * and draw the header; router.push/replace/back, <Link>, <Redirect> and the
 * hooks keep expo-router's names so the data code reads the same. The address
 * bar holds the route; history entries carry an index so the header's back
 * arrow knows when there is somewhere to go back to.
 */
import {
  Children,
  Component,
  createContext,
  isValidElement,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { t } from "./ui/i18n";

// ------------------------------------------------------------ the route tree

type Loader = () => Promise<{ default: ComponentType<any> }>;
type Node = { name: string; dirs: Map<string, Node>; files: Map<string, Loader>; layout?: Loader };

const webModules = import.meta.glob(["./app/**/*.tsx", "!./app/**/+*.tsx"]) as Record<string, Loader>;
const root: Node = { name: "", dirs: new Map(), files: new Map() };
/** Which routes are web screens (the rest still run on react-native-web). */
export const webRoutes = new Set<string>();
const entries: [string, Loader][] = [
  ...Object.entries(webModules).map(([k, l]) => { const key = k.replace("./app/", ""); webRoutes.add(key); return [key, l] as [string, Loader]; }),
];
for (const [key, loader] of entries) {
  const parts = key.replace(/\.tsx$/, "").split("/");
  let node = root;
  for (const dir of parts.slice(0, -1)) {
    if (!node.dirs.has(dir)) node.dirs.set(dir, { name: dir, dirs: new Map(), files: new Map() });
    node = node.dirs.get(dir)!;
  }
  const file = parts.at(-1)!;
  if (file === "_layout") node.layout = loader;
  else if (!file.startsWith("+") && !file.startsWith("_")) node.files.set(file, loader);
}

const isGroup = (n: string) => n.startsWith("(") && n.endsWith(")");
const isParam = (n: string) => n.startsWith("[") && n.endsWith("]") && !n.startsWith("[...");
const paramName = (n: string) => n.slice(1, -1);

type Step = { node: Node; name: string; consumed: string[] };
type Match = { steps: Step[]; leaf: Loader; leafName: string; params: Record<string, string> };

function walk(node: Node, segs: string[], params: Record<string, string>, steps: Step[]): Match | null {
  const [seg, ...rest] = segs;
  // Files at this level
  if (seg === undefined && node.files.has("index")) return { steps, leaf: node.files.get("index")!, leafName: "index", params };
  if (seg !== undefined && rest.length === 0 && node.files.has(seg) && !isGroup(seg)) {
    return { steps, leaf: node.files.get(seg)!, leafName: seg, params };
  }
  // Static directories
  if (seg !== undefined && !isGroup(seg) && node.dirs.has(seg)) {
    const d = node.dirs.get(seg)!;
    const m = walk(d, rest, params, [...steps, { node: d, name: seg, consumed: [seg] }]);
    if (m) return m;
  }
  // Groups named in the address
  if (seg !== undefined && isGroup(seg) && node.dirs.has(seg)) {
    const d = node.dirs.get(seg)!;
    const m = walk(d, rest, params, [...steps, { node: d, name: seg, consumed: [] }]);
    if (m) return m;
  }
  // Groups, transparently
  for (const [name, d] of node.dirs) {
    if (!isGroup(name)) continue;
    const m = walk(d, segs, params, [...steps, { node: d, name, consumed: [] }]);
    if (m) return m;
  }
  // Dynamic files and directories
  if (seg !== undefined && !isGroup(seg)) {
    if (rest.length === 0) {
      for (const [name, loader] of node.files) {
        if (isParam(name)) return { steps, leaf: loader, leafName: name, params: { ...params, [paramName(name)]: decodeURIComponent(seg) } };
      }
    }
    for (const [name, d] of node.dirs) {
      if (!isParam(name)) continue;
      const p = { ...params, [paramName(name)]: decodeURIComponent(seg) };
      const m = walk(d, rest, p, [...steps, { node: d, name, consumed: [seg] }]);
      if (m) return m;
    }
  }
  return null;
}

export function matchPath(pathname: string): Match | null {
  const segs = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  // "/" is the Today tab, as in the Android app (app/index.tsx only redirected there).
  if (segs.length === 0) return walk(root, ["(user)", "(tabs)"], {}, [{ node: root, name: "", consumed: [] }]);
  return walk(root, segs, {}, [{ node: root, name: "", consumed: [] }]);
}

// ---------------------------------------------------------------- location

type Loc = { pathname: string; search: string; idx: number };
let current: Loc = readLoc();
const listeners = new Set<() => void>();
function readLoc(): Loc {
  if (typeof window === "undefined") return { pathname: "/", search: "", idx: 0 };
  const idx = (history.state as { idx?: number } | null)?.idx ?? 0;
  return { pathname: location.pathname, search: location.search, idx };
}
function emit() {
  current = readLoc();
  listeners.forEach((l) => l());
}
if (typeof window !== "undefined") {
  if ((history.state as { idx?: number } | null)?.idx === undefined) history.replaceState({ idx: 0 }, "");
  window.addEventListener("popstate", emit);
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function useLocationState() {
  return useSyncExternalStore(subscribe, () => current, () => current);
}

type Href = string | { pathname: string; params?: Record<string, unknown> };

export function resolveHref(href: Href): string {
  let pathname: string;
  let params: Record<string, unknown> = {};
  if (typeof href === "string") pathname = href;
  else {
    pathname = href.pathname;
    params = { ...(href.params ?? {}) };
  }
  // Fill [param] placeholders; the rest go in the query string.
  pathname = pathname.replace(/\[([^\]]+)\]/g, (_, k) => {
    const val = params[k];
    delete params[k];
    return encodeURIComponent(String(val ?? ""));
  });
  const [path, query = ""] = pathname.split("?");
  const qs = new URLSearchParams(query);
  for (const [k, val] of Object.entries(params)) if (val !== undefined && val !== null) qs.set(k, typeof val === "string" ? val : JSON.stringify(val));
  // Strip group segments from the address: /(user)/(tabs)/ → /
  let clean = path.split("/").filter((s) => s && !isGroup(s)).join("/");
  clean = "/" + clean;
  // Relative hrefs ("edit") resolve against the current path
  if (!path.startsWith("/")) clean = current.pathname.replace(/\/[^/]*$/, "/") + path;
  const s = qs.toString();
  const target = matchPath(path.startsWith("/") ? path : clean) ? (path.startsWith("/") ? path : clean) : clean;
  // Keep group segments only when they're needed to reach the route
  const viaClean = matchPath(clean);
  const finalPath = viaClean && sameLeaf(viaClean, matchPath(target)) ? clean : target;
  return finalPath + (s ? `?${s}` : "");
}
function sameLeaf(a: Match | null, b: Match | null) {
  return !!a && !!b && a.leaf === b.leaf;
}

function go(href: Href, mode: "push" | "replace") {
  const url = resolveHref(href);
  if (url === current.pathname + current.search) return;
  if (mode === "push") history.pushState({ idx: current.idx + 1 }, "", url);
  else history.replaceState({ idx: current.idx }, "", url);
  window.scrollTo(0, 0);
  emit();
}

export const router = {
  push: (href: Href) => go(href, "push"),
  navigate: (href: Href) => go(href, "push"),
  replace: (href: Href) => go(href, "replace"),
  back: () => (current.idx > 0 ? history.back() : go("/", "replace")),
  canGoBack: () => current.idx > 0,
  dismiss: () => router.back(),
  dismissAll: () => go("/", "replace"),
  setParams: (p: Record<string, unknown>) => {
    const qs = new URLSearchParams(current.search);
    for (const [k, val] of Object.entries(p)) qs.set(k, String(val));
    history.replaceState(history.state, "", `${current.pathname}?${qs}`);
    emit();
  },
};
export const useRouter = () => router;

// ------------------------------------------------------------------ hooks

const ParamsContext = createContext<Record<string, string>>({});

export function useLocalSearchParams<T = Record<string, string>>(): T {
  const dyn = useContext(ParamsContext);
  const { search } = useLocationState();
  return useMemo(() => {
    const out: Record<string, string> = { ...dyn };
    new URLSearchParams(search).forEach((val, k) => (out[k] = val));
    return out as T;
  }, [dyn, search]);
}
export const useGlobalSearchParams = useLocalSearchParams;
export function usePathname() {
  return useLocationState().pathname;
}
export function useSegments() {
  return usePathname().split("/").filter(Boolean);
}
export function useFocusEffect(effect: () => void | (() => void)) {
  // A screen is focused while it's shown.
  useEffect(effect, [effect]);
}
export function useNavigation() {
  const sink = useContext(OptionsContext);
  return useMemo(
    () => ({
      setOptions: (o: ScreenOptions) => sink?.(o),
      goBack: router.back,
      canGoBack: router.canGoBack,
      navigate: (name: string, params?: Record<string, unknown>) => router.push({ pathname: name, params }),
      addListener: () => () => {},
      getState: () => ({ routes: [] }),
      dispatch: () => {},
    }),
    [sink],
  );
}
export function useRootNavigationState() {
  return { key: "root" };
}

export function Redirect({ href }: { href: Href }) {
  useLayoutEffect(() => router.replace(href), [typeof href === "string" ? href : JSON.stringify(href)]);
  return null;
}

export function Link({ href, asChild, children, replace, style, className, onPress: _p, ...rest }: { href: Href; asChild?: boolean; children: ReactNode; replace?: boolean; style?: any; className?: string; [k: string]: any }) {
  const onClick = (e?: { preventDefault?: () => void; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean }) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey)) return; // let the browser open a new tab
    e?.preventDefault?.();
    replace ? router.replace(href) : router.push(href);
  };
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<any>;
    return { ...child, props: { ...child.props, onPress: onClick, onClick } } as ReactElement;
  }
  return (
    <a href={resolveHref(href)} onClick={onClick} className={className} style={Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style} {...rest}>
      {children}
    </a>
  );
}

export class ErrorBoundary extends Component<{ children?: ReactNode; error?: Error }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="page page--center" role="alert">
          <h1 className="section-title">{t("Something went wrong")}</h1>
          <p className="muted">{this.state.error.message}</p>
          <div className="btn-row">
            <button className="btn" onClick={() => this.setState({ error: null })}>{t("Try again")}</button>
            <button className="btn btn--light" onClick={() => router.replace("/")}>{t("Go to Today")}</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --------------------------------------------------------- the navigators

export type ScreenOptions = {
  title?: string;
  headerShown?: boolean;
  headerTitle?: string | ((p: any) => ReactNode);
  headerLeft?: (p: any) => ReactNode;
  headerRight?: (p: any) => ReactNode;
  headerTitleAlign?: "left" | "center";
  headerTitleStyle?: any;
  headerStyle?: any;
  headerShadowVisible?: boolean;
  headerTintColor?: string;
  headerBackVisible?: boolean;
  href?: string | null;
  tabBarIcon?: (p: { focused: boolean; color: string; size: number }) => ReactNode;
  tabBarStyle?: any;
  tabBarActiveTintColor?: string;
  tabBarInactiveTintColor?: string;
  [k: string]: unknown;
};

type ChildRoute = { name: string; base: string; render: () => ReactNode };
const ChildContext = createContext<ChildRoute | null>(null);
const OptionsContext = createContext<((o: ScreenOptions) => void) | null>(null);

function screensOf(children: ReactNode) {
  const map = new Map<string, ScreenOptions | ((p: any) => ScreenOptions)>();
  const order: string[] = [];
  Children.forEach(children, (c) => {
    if (isValidElement(c) && (c.props as { name?: string }).name) {
      const p = c.props as { name: string; options?: ScreenOptions };
      map.set(p.name, p.options ?? {});
      order.push(p.name);
    }
  });
  return { map, order };
}

function optionsFor(map: Map<string, any>, name: string) {
  // A folder with its own layout is named by its first segment ("settings" for settings/profile).
  const o = map.get(name) ?? map.get(name.replace(/\/index$/, "")) ?? map.get(name.split("/")[0]) ?? {};
  return typeof o === "function" ? o({ route: { name } }) : o;
}

function useScreenOptions(resetKey: string) {
  const [own, setOwn] = useState<ScreenOptions>({});
  const last = useRef(resetKey);
  if (last.current !== resetKey) {
    last.current = resetKey;
    if (Object.keys(own).length) setOwn({});
  }
  const sink = useCallback((o: ScreenOptions) => setOwn((prev) => ({ ...prev, ...o })), []);
  return [own, sink] as const;
}

function ScreenSlot({ child }: { child: ChildRoute }) {
  return <Suspense fallback={<Loading />}>{child.render()}</Suspense>;
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return <div className="spinner" role="status" aria-label={label} />;
}

/** A Stack layout: the header for the current screen, then the screen. */
function StackNav({ children, screenOptions, noBack }: { children?: ReactNode; screenOptions?: ScreenOptions; initialRouteName?: string; noBack?: boolean }) {
  const child = useContext(ChildContext);
  const loc = useLocationState();
  const [own, sink] = useScreenOptions(loc.pathname);
  if (!child) return null;
  const { map } = screensOf(children);
  const opts: ScreenOptions = { ...(screenOptions ?? {}), ...optionsFor(map, child.name), ...own };
  return (
    <OptionsContext.Provider value={sink}>
      <div className="screen" data-route={child.name}>
        {opts.headerShown !== false ? <Header options={opts} noBack={noBack} /> : null}
        <div className="screen-body">
          <ScreenSlot child={child} />
        </div>
      </div>
    </OptionsContext.Provider>
  );
}

function StackScreen({ options }: { name?: string; options?: ScreenOptions | ((p: any) => ScreenOptions) }) {
  const sink = useContext(OptionsContext);
  const resolved = typeof options === "function" ? options({}) : options;
  const key = JSON.stringify(resolved ?? {}, (_k, val) => (typeof val === "function" ? "ƒ" : val));
  useLayoutEffect(() => {
    if (resolved) sink?.(resolved);
  }, [key]);
  return null;
}

export const Stack = Object.assign(StackNav, { Screen: StackScreen });
/** For web screens: set the header from inside the screen. */
export const Screen = StackScreen;
export function Slot() {
  const child = useContext(ChildContext);
  return child ? <ScreenSlot child={child} /> : null;
}

/** Tabs: like a Stack without a back arrow. The menu itself is the app shell's. */
function TabsNav(props: { children?: ReactNode; screenOptions?: ScreenOptions }) {
  return <StackNav {...props} noBack />;
}
export const Tabs = Object.assign(TabsNav, { Screen: StackScreen });

function Header({ options: o, noBack }: { options: ScreenOptions; noBack?: boolean }) {
  const tint = o.headerTintColor ?? "#222222";
  // Literal titles from the layouts are English keys: translate them here, in one place.
  const tr = (x: any) => (typeof x === "string" ? t(x) : x);
  const title = typeof o.headerTitle === "function" ? o.headerTitle({ children: tr(o.title) }) : tr(o.headerTitle ?? o.title ?? "");
  const left = o.headerLeft
    ? o.headerLeft({ canGoBack: router.canGoBack(), tintColor: tint })
    : !noBack && o.headerBackVisible !== false
      ? (
          <button type="button" className="icon-btn" aria-label={t("Back")} onClick={router.back}>
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          </button>
        )
      : null;
  const center = (o.headerTitleAlign ?? "left") === "center" || !!o.headerLeft || !noBack;
  return (
    <header className="topbar" data-shadow={o.headerShadowVisible === false ? "false" : "true"} data-align={center ? "center" : "left"} style={o.headerStyle?.backgroundColor ? { background: o.headerStyle.backgroundColor, backdropFilter: "none" } : undefined}>
      <div className="topbar-side">{left}</div>
      {typeof title === "string" ? (title ? <h1 className="topbar-title">{title}</h1> : <div className="topbar-title" />) : <div className="topbar-title">{title}</div>}
      <div className="topbar-side topbar-side--right">{o.headerRight ? o.headerRight({ tintColor: tint }) : null}</div>
    </header>
  );
}

// ------------------------------------------------------------ the app root

const lazyCache = new Map<Loader, ComponentType<any>>();
function lazyOf(l: Loader) {
  if (!lazyCache.has(l)) lazyCache.set(l, lazy(l));
  return lazyCache.get(l)!;
}

/** Renders the matched route: each layout wraps the rest. */
export function ExpoRouterRoot({ notFound }: { notFound?: ReactNode }) {
  const loc = useLocationState();
  const match = useMemo(() => matchPath(loc.pathname), [loc.pathname]);
  if (!match) return <>{notFound ?? <div className="page"><h1>{t("Not found")}</h1></div>}</>;
  const { steps, leaf, leafName, params } = match;
  const layoutIdx = steps.map((s, i) => (s.node.layout ? i : -1)).filter((i) => i >= 0);

  // Build from the inside out.
  const Leaf = lazyOf(leaf);
  let render: () => ReactNode = () => <Leaf key={loc.pathname} />;
  for (let k = layoutIdx.length - 1; k >= 0; k--) {
    const i = layoutIdx[k];
    const next = layoutIdx[k + 1] ?? steps.length;
    // Include the nested layout's own folder: (me)'s child for /settings/profile is "settings".
    const rel = steps.slice(i + 1, next === steps.length ? next : next + 1).map((s) => s.name);
    const name = next === steps.length ? [...rel, leafName].join("/") : rel.join("/");
    const base = "/" + steps.slice(0, i + 1).flatMap((s) => s.consumed).map(encodeURIComponent).join("/");
    const Layout = lazyOf(steps[i].node.layout!);
    const inner = render;
    const childRoute: ChildRoute = { name, base: base.endsWith("/") ? base : base + "/", render: inner };
    render = () => (
      <ChildContext.Provider value={childRoute}>
        <Layout />
      </ChildContext.Provider>
    );
  }
  return (
    <ParamsContext.Provider value={params}>
      <ErrorBoundary key={loc.pathname}>
        <Suspense fallback={<Loading />}>{render()}</Suspense>
      </ErrorBoundary>
    </ParamsContext.Provider>
  );
}

/** The current address without group segments: "/(user)/(tabs)/me" → "/me". */
export function useCleanPath() {
  const p = useLocationState().pathname;
  return "/" + p.split("/").filter((s) => s && !isGroup(s)).join("/");
}
