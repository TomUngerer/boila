/**
 * The auth context object, on its own so dev hot updates never recreate it.
 * AuthProvider.tsx exports hooks next to its component, so Fast Refresh
 * re-runs that whole module (and it imports the router, which changes often).
 * A createContext() there made a new context each time: screens re-imported
 * after the update read the new one while the mounted provider still filled
 * the old one, and useAuth threw "must be used within an AuthProvider".
 */
import { createContext } from "react"

export type AuthContextValue = {
	loading: boolean
	session: { user: { id: string } } | null
	userId: string | null
	username: string | null
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
