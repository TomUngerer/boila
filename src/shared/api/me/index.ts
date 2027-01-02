import { type AccountLanguage } from "@/constants/Data"
import { showErrorToast } from "@/helpers/toastHelpers"
import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export type Me = {
	user_id?: string
	username?: string
	email?: string
	f_name?: string
	l_name?: string
	created_at?: Date
	updated_at?: Date
	image?: string | null
	avatar?: string | null
	gender?: string | null
	height?: number | null
	weight?: number | null
	dob?: string | null
	language?: AccountLanguage
	/** Ninja mode: nobody else sees their visits. */
	ninja?: boolean
	/** A new account that hasn't seen the welcome screens. */
	welcome?: boolean
	/** Signed up with Google: there's no password. */
	googleOnly?: boolean
	/** Can add and correct places and drinks. */
	canEdit?: boolean
}

export const useMe = () => {
	const { userId } = useAuth()
	return useQuery<Me>({
		queryKey: ["users", "me"],
		queryFn: async () => {
			const me = await q(api.people.me, {})
			if (!me) throw new Error("Not signed in")
			return me as unknown as Me
		},
		enabled: !!userId,
	})
}

const PROFILE_KEYS = ["username", "f_name", "l_name", "dob", "gender", "height", "weight", "language", "city", "image", "email", "nearby_alerts", "night_nudge", "ninja", "welcome"]

export const useUpdateMe = () => {
	const queryClient = useQueryClient()
	const { userId } = useAuth()
	return useMutation({
		async mutationFn({ updates }: { updates: any }) {
			const picked: Record<string, unknown> = {}
			for (const k of PROFILE_KEYS) if (updates?.[k] !== undefined) picked[k] = updates[k]
			if (typeof picked.dob === "object" && picked.dob) picked.dob = (picked.dob as Date).toISOString().slice(0, 10)
			for (const k of ["height", "weight"]) if (picked[k] === "" ) picked[k] = null
			for (const k of ["height", "weight"]) if (typeof picked[k] === "string") picked[k] = Number(picked[k])
			await m(api.people.updateMe, { updates: picked as any })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["users", "me"] })
			await queryClient.invalidateQueries({ queryKey: ["avatars", userId] })
		},
		async onError(error) {
			showErrorToast(error.message)
		},
	})
}

export const useIsAdmin = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["users", "me", "admin"],
		queryFn: () => q(api.people.isAdmin, {}),
		enabled: !!userId,
	})
}
