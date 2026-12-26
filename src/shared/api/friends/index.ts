import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useCallback, useMemo } from "react"



export const useUserRelationships = (
	id: string | null,
	type: "friends" | "followers"
) => {
	return useQuery({
		queryKey: [type, id],
		queryFn: () => q(api.people.relationships, { userId: id as any, type }),
		enabled: !!id,
	})
}

type Friend = {
  id: string;
  user_id: string;
  created_at: string;
};

export const useFriendRelationship = (friendId: string) => {
  const { userId } = useAuth()
  const queryClient = useQueryClient()

  const { data: meFollowers, ...meFollowersQuery } = useUserRelationships(
    userId,
    "followers"
  )
  const { data: meFriends, ...meFriendsQuery } = useUserRelationships(
    userId,
    "friends"
  )

  const isFriend = useMemo(() => 
    meFriends?.find((item) => item.user_id === friendId) ?? null,
    [meFriends, friendId]
  )

  const followsMe = useMemo(() => 
    meFollowers?.some((item) => item.user_id === friendId) ?? false,
    [meFollowers, friendId]
  )

  const isLoading = meFollowersQuery.isLoading || meFriendsQuery.isLoading

  const addFriend = useMutation({
    mutationFn: async () => {
      await m(api.people.follow, { friendId: friendId as any })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friends", userId] })
      queryClient.invalidateQueries({ queryKey: ["followers", friendId] })
    },
    onError: (error) => console.error("Add friend error:", error),
  })

  const removeFriend = useMutation({
    mutationFn: async () => {
      await m(api.people.unfollow, { friendId: friendId as any })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friends", userId] })
      queryClient.invalidateQueries({ queryKey: ["followers", friendId] })
    },
    onError: (error) => console.error("Remove friend error:", error),
  })

  const toggleFriendship = useCallback(() => {
    isFriend ? removeFriend.mutate() : addFriend.mutate()
  }, [isFriend, removeFriend, addFriend])

  return {
    isFriend,
    followsMe,
    isLoading,
    toggleFriendship,
    error: meFollowersQuery.error || meFriendsQuery.error,
  }
}