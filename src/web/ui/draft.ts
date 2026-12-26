import { useQuery, useQueryClient } from "@tanstack/react-query";

/** Form state that survives a trip to a picker screen and back (kept in the query cache). */
export function useDraft<T>(key: string, initial: () => T) {
  const queryClient = useQueryClient();
  const qk = ["draft", key];
  // Seeded with initialData (and never stale) so there is no fetch on mount: a mount
  // fetch read the cache before a form's prefill effect ran, then resolved after it
  // and wrote the empty draft back over the prefill (Edit drink opened blank).
  const seed = () => queryClient.getQueryData<T>(qk) ?? initial();
  const { data } = useQuery({ queryKey: qk, queryFn: seed, initialData: seed, staleTime: Infinity, gcTime: Infinity });
  const value = (data ?? queryClient.getQueryData<T>(qk) ?? initial()) as T;
  const set = (patch: Partial<T> | ((v: T) => T)) => {
    const cur = (queryClient.getQueryData<T>(qk) ?? value) as T;
    queryClient.setQueryData(qk, typeof patch === "function" ? (patch as (v: T) => T)(cur) : { ...cur, ...patch });
  };
  const clear = () => queryClient.removeQueries({ queryKey: qk });
  return [value, set, clear] as const;
}
