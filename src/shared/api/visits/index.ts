import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
	endOfDay,
	endOfMonth,
	endOfWeek,
	endOfYear,
	format,
	startOfDay,
	startOfMonth,
	startOfWeek,
	startOfYear,
} from "date-fns"

/** Convex ids are strings; anything else (a stale link) finds nothing. */
const looksLikeId = (id: unknown) => typeof id === "string" && /^[a-z0-9]{20,}$/.test(id)

export const useUserVisit = (id: string) => {
	return useQuery({
		queryKey: ["user_visits", id],
		queryFn: async () => {
			if (!looksLikeId(id)) return {}
			return ((await q(api.visits.visit, { id: id as any })) ?? {}) as any
		},
		enabled: !!id,
	})
}

export function periodBounds(date: Date, period: "day" | "week" | "month" | "year") {
	if (period === "day") return { start: startOfDay(date), end: endOfDay(date) }
	if (period === "week") return { start: startOfWeek(date, { weekStartsOn: 1 }), end: endOfWeek(date, { weekStartsOn: 1 }) }
	if (period === "month") return { start: startOfMonth(date), end: endOfMonth(date) }
	return { start: startOfYear(date), end: endOfYear(date) }
}

export const useUserVisitListByPeriod = (
	userId: string | null,
	date: Date,
	period: "day" | "week" | "month" | "year"
) => {
	const { start, end } = periodBounds(date, period)
	return useQuery({
		queryKey: [
			"user_visits",
			userId,
			period === "day"
				? format(date, "dd/MM/yyyy")
				: period === "week"
				? { weekStart: start, weekEnd: end }
				: period === "month"
				? format(date, "MM/yyyy")
				: format(date, "yyyy"),
		],
		queryFn: () =>
			q(api.visits.visitsByPeriod, { userId: (userId as any) ?? null, start: start.getTime(), end: end.getTime() }) as Promise<any>,
		enabled: !!userId || !!date,
	})
}

export const useUserVisitLatest = (userId: string | null) => {
	return useQuery({
		queryKey: ["user_visits", userId, "latest"],
		queryFn: async () => ((await q(api.visits.latestVisit, { userId: userId as any })) ?? {}) as any,
		enabled: !!userId,
	})
}

export const useUserVisitCurrent = (userId: string | null) => {
	return useQuery({
		queryKey: ["user_visits", userId, "current"],
		queryFn: () => q(api.visits.currentVisit, { userId: userId as any, now: Date.now() }) as Promise<any>,
		enabled: !!userId,
	})
}

function useInvalidateVisits() {
	const queryClient = useQueryClient()
	return async () => {
		await queryClient.invalidateQueries({ queryKey: ["user_visits"] })
		await queryClient.invalidateQueries({ queryKey: ["user_visit_stats"] })
		await queryClient.invalidateQueries({ queryKey: ["wellbeing"] })
		// A check-in makes the place "been".
		await queryClient.invalidateQueries({ queryKey: ["been_locations"] })
	}
}

const visitFields = (visit: any) => ({
	timestamp: visit.timestamp,
	location_id: visit.location_id !== undefined ? Number(visit.location_id) : undefined,
	expires: visit.expires,
	is_private_session: visit.is_private_session,
	attendee_ids: visit.attendee_ids,
})

export const useInsertUserVisit = () => {
	const invalidate = useInvalidateVisits()
	return useMutation({
		async mutationFn(visit: any) {
			return await m(api.visits.insertVisit, visitFields(visit))
		},
		onSuccess: invalidate,
	})
}

export const useUpdateUserVisit = () => {
	const invalidate = useInvalidateVisits()
	return useMutation({
		async mutationFn(visit: any) {
			return await m(api.visits.updateVisit, { id: visit.id, ...visitFields(visit) })
		},
		onSuccess: invalidate,
	})
}

export const useDeleteUserVisit = () => {
	const invalidate = useInvalidateVisits()
	return useMutation({
		async mutationFn(id: string) {
			await m(api.visits.deleteVisit, { id: id as any })
		},
		onSuccess: invalidate,
	})
}

export type FriendOut = { user_id: string; username: string; location: { id: number; name: string }; since: string }

/** Friends with an open, non-private visit; refreshed every two minutes. */
export const useFriendsOut = (userId: string | null) => {
	const minute = Math.floor(Date.now() / 60_000) * 60_000
	return useQuery({
		queryKey: ["friends_out", userId],
		queryFn: () => q(api.visits.friendsOut, { now: minute }) as Promise<FriendOut[]>,
		enabled: !!userId,
		refetchInterval: 120_000,
	})
}

export type PlaceActivity = {
	id: string
	timestamp: string
	ml: number
	location_id: number
	user: { user_id: string; username: string } | null
	drink: { id: number; name: string; brewery: string | null }
}

/** The latest drink at each place, for the Explore map's cards. */
export const useRecentActivityByPlace = () =>
	useQuery({
		queryKey: ["recent_activity_by_place"],
		queryFn: () => q(api.visits.recentActivityByPlace, {}) as Promise<PlaceActivity[]>,
		refetchInterval: 60_000,
	})
