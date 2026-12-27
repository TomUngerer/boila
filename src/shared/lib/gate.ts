/**
 * Holds data calls until the session is confirmed. The app opens at once from the phone's saved
 * session and copies (src/web/offline/saved.ts); a call sent before Convex knows who's asking would
 * come back empty and replace a good copy. With no signal, calls simply wait here.
 */
let open: (() => void) | null = null
let wait: Promise<void> | null = null

export function holdCalls() {
	wait ??= new Promise((resolve) => (open = resolve))
}
export function releaseCalls() {
	open?.()
	open = wait = null
}
/** Resolves once calls may go out. */
export const callsAllowed = () => wait ?? Promise.resolve()
