import { useState, useMemo } from "react"
import { useUserList } from "@/api/users"
import { useUserRelationships } from "@/api/friends"
import { useSelectedUsersQuery } from "../selected"

interface User {
	user_id: string
	f_name: string
	l_name: string
	username: string
	isFriends: boolean
}

const useUserSearch = (userId: string) => {
	const { data } = useSelectedUsersQuery()

	const [selectedUserIds, setSelectedUserIds] = useState<string[]>(data || [])
	const [query, setQuery] = useState("")

	const {
		data: allUsers,
		isError: allUsersIsError,
		isPending: allUsersIsPending,
		error: allUsersError,
	} = useUserList()

	const {
		data: friendsData,
		isError: friendsIsError,
		error: friendsError,
		isPending: friendsIsPending,
	} = useUserRelationships(userId, "friends")

	const isLoading = allUsersIsPending || friendsIsPending

	const error = allUsersIsError
		? allUsersError
		: friendsIsError
		? friendsError
		: undefined

	const handleAddUserId = (id: string) => {
		setSelectedUserIds((prev) => [...prev, id])
	}

	const handleRemoveUserId = (id: string) => {
		setSelectedUserIds(selectedUserIds.filter((userId) => userId !== id))
	}

	const createUserObject = (user: any, isFriend = false): User => ({
		user_id: user.user_id,
		f_name: user.f_name,
		l_name: user.l_name,
		username: user.username,
		isFriends: isFriend,
	})

	const [friends, nonFriends, searchResults, suggestions, selectedUsers] =
		useMemo(() => {
			if (isLoading || error) return [[], [], [], [], []]

			const friendsUserIds = friendsData?.map((u) => u.user_id) || []

			let friends: User[] = (allUsers || [])
				.filter((u) => u.user_id !== userId)
				.filter((u) => friendsUserIds.includes(u.user_id))
				.map((f) => createUserObject(f, true))
				.slice(0, 10)

			let nonFriends: User[] = (allUsers || [])
				.filter((u) => u.user_id !== userId)
				.filter((u) => !friendsUserIds.includes(u.user_id))
				.map((f) => createUserObject(f, false))
				.slice(0, 10)

			const selectedUsers = allUsers?.filter((u) =>
				selectedUserIds.includes(u.user_id)
			)

			let suggestions: User[] = friends

			if (suggestions.length < 10) {
				nonFriends = nonFriends.slice(0, 10 - suggestions.length)
				suggestions = [...friends, ...nonFriends]
			}

			suggestions = suggestions.filter(
				(u) => !selectedUserIds.includes(u.user_id)
			)

			const searchResults: User[] | undefined =
				query.length > 0
					? allUsers
							?.filter(
								(u) =>
									u.f_name.toLowerCase().includes(query.toLowerCase()) ||
									u.l_name.toLowerCase().includes(query.toLowerCase()) ||
									u.username.toLowerCase().includes(query.toLowerCase())
							)
							.filter((u) => !selectedUserIds.includes(u.user_id))
							.map((u) => createUserObject(u))
							.slice(0, 10)
					: []

			return [friends, nonFriends, searchResults, suggestions, selectedUsers]
		}, [allUsers, friendsData, isLoading, error, query, selectedUserIds])

	return {
		query,
		setQuery,
		selectedUserIds,
		handleAddUserId,
		handleRemoveUserId,
		searchResults,
		suggestions,
		selectedUsers,
		isLoading,
		error,
	}
}

export default useUserSearch
