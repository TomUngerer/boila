import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useConvexAuth } from "convex/react";
import Icon from "../ui/Icon";
import { t } from "../ui/i18n";
import { savedWhen, useLate, useOnline } from "./online";

/** What the screens are drawn from: when the oldest copy on screen was saved, and whether something isn't on this phone. */
function useOnScreen(watch: boolean) {
  const client = useQueryClient();
  const [state, setState] = useState<{ at?: number; missing: boolean }>({ missing: false });
  useEffect(() => {
    if (!watch) return;
    const cache = client.getQueryCache();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      timer = undefined;
      const shown = cache.findAll({ type: "active" }).filter((q) => q.queryKey[0] !== "selected" && q.queryKey[0] !== "draft" && q.queryKey[0] !== "friends_out" && q.queryKey[0] !== "last_person_by_place");
      const times = shown.map((q) => q.state.dataUpdatedAt).filter(Boolean);
      const next = { at: times.length ? Math.min(...times) : undefined, missing: shown.some((q) => q.state.status === "pending") };
      setState((prev) => (prev.at === next.at && prev.missing === next.missing ? prev : next));
    };
    // After the render that caused it, once for a burst of changes.
    const soon = () => { timer ??= setTimeout(read, 50); };
    soon();
    const stop = cache.subscribe(soon);
    return () => { stop(); clearTimeout(timer); };
  }, [client, watch]);
  return state;
}

/** One line above the page when it isn't live: no signal, or a network that doesn't answer. */
export default function OfflineBar() {
  const online = useOnline();
  const { isLoading } = useConvexAuth();
  const unreachable = useLate(online && isLoading, 4000);
  const { at, missing } = useOnScreen(!online || unreachable);
  const text = online
    ? unreachable ? t("Slow connection: this is what your phone had saved.") : null
    : missing ? t("Offline. Part of this page isn't saved on your phone.")
      : at ? t("Offline. Last updated: %{when}.", { when: savedWhen(at) }) : t("You're offline.");
  return (
    <div role="status">
      {text ? <p className="offline-bar"><Icon name="cloud" size={14} /> {text}</p> : null}
    </div>
  );
}
