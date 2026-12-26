import { useQuery } from "@tanstack/react-query"

/**
 * The Android app downloaded every user's email to check sign-ups. Emails
 * stay private here: sign-up itself says when an email already has an account.
 */
export const useAllUserEmails = () => {
	return useQuery({
		queryKey: ["all-emails"],
		queryFn: async () => [] as string[],
	})
}
