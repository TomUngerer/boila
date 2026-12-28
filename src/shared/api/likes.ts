import type { QueryClient, QueryKey } from "@tanstack/react-query"

/** Shows a like (or "not for me") at once, before the server answers: adds `id` to your saved ids, or takes it out. */
export async function flip(queryClient: QueryClient, queryKey: QueryKey, id: number, isOn: boolean) {
	await queryClient.cancelQueries({ queryKey })
	queryClient.setQueryData<number[]>(queryKey, (ids = []) => (isOn ? ids.filter((i) => i !== id) : [...ids, id]))
}
