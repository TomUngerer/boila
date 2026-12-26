/** A crawl being planned or changed, kept in the query cache (useDraft) across the stop-picker screens. */
import { useEffect, useRef } from "react";
import { useLocationListByIds } from "@/api/locations";
import { useDraft } from "./draft";

export type CrawlDraft = { title: string; excerpt: string; description: string; image: string | null; preview: string | null; is_featured: boolean; stops: { id: number; name: string }[] };

export function useCrawlDraft(key: string, crawl?: any) {
  const [draft, set, clear] = useDraft<CrawlDraft>(key, () => ({ title: "", excerpt: "", description: "", image: null, preview: null, is_featured: false, stops: [] }));
  const { data: initialStops } = useLocationListByIds(crawl?.location_ids ?? []);
  const loaded = useRef(false);
  useEffect(() => {
    if (!crawl || loaded.current || draft.title) return;
    if (crawl.location_ids?.length && !initialStops) return;
    loaded.current = true;
    set({ title: crawl.title ?? "", excerpt: crawl.excerpt ?? "", description: crawl.description ?? "", image: crawl.image ?? null, preview: crawl.image ?? null, is_featured: !!crawl.is_featured, stops: ((initialStops as any[]) ?? []).map((l) => ({ id: l.id, name: l.name })) });
  }, [crawl, initialStops]);
  return [draft, set, clear] as const;
}
