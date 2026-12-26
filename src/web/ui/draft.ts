import { useQuery, useQueryClient } from "@tanstack/react-query";

/** Form state that survives a trip to a picker screen and back (kept in the query cache). */
export function useDraft<T>(key: string, initial: () => T) {
  const queryClient = useQueryClient();
  const qk = ["draft", key];
  const { data } = useQuery({ queryKey: qk, queryFn: () => queryClient.getQueryData<T>(qk) ?? initial(), staleTime: Infinity, gcTime: Infinity });
  const value = (data ?? queryClient.getQueryData<T>(qk) ?? initial()) as T;
  const set = (patch: Partial<T> | ((v: T) => T)) => {
    const cur = (queryClient.getQueryData<T>(qk) ?? value) as T;
    queryClient.setQueryData(qk, typeof patch === "function" ? (patch as (v: T) => T)(cur) : { ...cur, ...patch });
  };
  const clear = () => queryClient.removeQueries({ queryKey: qk });
  return [value, set, clear] as const;
}
