/**
 * Who is signed in, from Convex Auth. Same context as the Android app's
 * Supabase provider ({ loading, session, userId, username }).
 *
 * The auth hooks also register their functions in lib/supabase.ts, so the
 * original sign-in screens keep calling `supabase.auth.*`.
 */
import { useAuthActions } from "@convex-dev/auth/react"
import {
	useSignInWithEmailPassword,
	useSignUpWithEmailPassword,
	useStartPasswordRecovery,
} from "@convex-dev/auth/methods/email-password/react"
import { useSendEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react"
import { useQueryClient } from "@tanstack/react-query"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { router } from "../../web/router"
import { type PropsWithChildren, useContext, useEffect, useRef } from "react"
import { api } from "@/lib/convex"
import Splash from "../../web/ui/Splash"
import CompleteProfile from "../../web/ui/CompleteProfile"
import { authFns, clearPendingProfile, loadPendingProfile } from "@/lib/supabase"
import { AuthContext, type AuthContextValue as ContextProps } from "./authContext"

export default function AuthProvider({ children }: PropsWithChildren) {
	const queryClient = useQueryClient()
	const { isLoading, isAuthenticated } = useConvexAuth()
	const me = useQuery(api.people.me, isAuthenticated ? {} : "skip")
	const updateMe = useMutation(api.people.updateMe)

	// Register the auth functions for the original screens.
	const { signOut } = useAuthActions()
	const { signIn } = useSignInWithEmailPassword(api.auth)
	const { signUp } = useSignUpWithEmailPassword(api.auth)
	const { startPasswordRecovery } = useStartPasswordRecovery(api.auth)
	const { sendMagicLink } = useSendEmailMagicLink(api.auth)
	authFns.signIn = signIn
	authFns.signUp = signUp
	authFns.startPasswordRecovery = startPasswordRecovery
	authFns.sendMagicLink = sendMagicLink
	authFns.signOut = async () => {
		await signOut()
		queryClient.removeQueries()
		router.replace("/sign-in")
	}

	// A new account gets the profile typed on the sign-up form once its
	// email link signs it in (in this browser).
	const saving = useRef(false)
	useEffect(() => {
		if (!me || !me.needsProfile || saving.current) return
		const pending = loadPendingProfile()
		if (!pending) return
		saving.current = true
		updateMe({ updates: pending as any })
			.then(() => clearPendingProfile())
			.catch(() => {})
			.finally(() => (saving.current = false))
	}, [me])

	// Signed out elsewhere (or the session ended): drop cached data.
	const wasIn = useRef(false)
	useEffect(() => {
		if (isAuthenticated) wasIn.current = true
		else if (wasIn.current && !isLoading) {
			wasIn.current = false
			queryClient.removeQueries()
		}
	}, [isAuthenticated, isLoading])

	const loading = isLoading || (isAuthenticated && me === undefined)
	const ready = isAuthenticated && !!me && !me.needsProfile
	const contextValue: ContextProps = {
		loading,
		session: ready ? { user: { id: me!.user_id } } : null,
		userId: ready ? me!.user_id : null,
		username: ready ? me!.username : null,
	}
	// Wait for the session before showing any screen, so a refresh on a deep
	// link doesn't bounce through sign-in.
	return (
		<AuthContext.Provider value={contextValue}>
			{loading || (isAuthenticated && me?.needsProfile && loadPendingProfile()) ? (
				<Splash />
			) : isAuthenticated && me?.needsProfile ? (
				<CompleteProfile />
			) : (
				children
			)}
		</AuthContext.Provider>
	)
}

export const useAuth = () => {
	const context = useContext(AuthContext)
	if (context === undefined) {
		throw new Error("useAuth must be used within an AuthProvider")
	}
	return context
}

/** Signed in but the sign-up profile (username...) isn't saved yet. */
export function useNeedsProfile() {
	const { isAuthenticated } = useConvexAuth()
	const me = useQuery(api.people.me, isAuthenticated ? {} : "skip")
	return !!me && me.needsProfile
}
