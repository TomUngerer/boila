import { useMemo, useState } from "react";
import { useUserRelationships } from "@/api/friends";
import { useAuth } from "@/providers/AuthProvider";
import { Screen, useLocalSearchParams } from "../../../../../router";
import { Segmented } from "../../../../../ui/Field";
import { UserRow } from "../../../../../ui/rows";
import { Empty, SkeletonList } from "../../../../../ui/State";
import { t } from "../../../../../ui/i18n";

type Tab = "mutual" | "followers" | "friends";

/** Followers / following (and mutual friends, on someone else's profile). */
export default function Relationships() {
  const { userId } = useAuth();
  const { id, username, type } = useLocalSearchParams<{ id: string; username: string; type?: string; initialTab?: string }>();
  const followers = useUserRelationships(id, "followers");
  const friends = useUserRelationships(id, "friends");
  const mine = useUserRelationships(userId || "", "friends");
  const isMe = userId === id;
  const lists = useMemo(() => {
    const f = (friends.data ?? []) as any[];
    const m = (mine.data ?? []) as any[];
    const mutual = isMe ? [] : f.filter((u) => m.some((x) => x.user_id === u.user_id));
    return { mutual, followers: (followers.data ?? []) as any[], friends: isMe ? m : f.filter((u) => !mutual.some((x) => x.user_id === u.user_id)) };
  }, [followers.data, friends.data, mine.data, isMe]);
  const tabs: Tab[] = isMe ? ["followers", "friends"] : ["mutual", "followers", "friends"];
  const [tab, setTab] = useState<Tab>(type === "friends" ? "friends" : type === "followers" ? "followers" : tabs[0]);
  const label = (k: Tab) => k === "mutual" ? t("%{n} mutual", { n: lists.mutual.length }) : k === "followers" ? t(lists.followers.length === 1 ? "%{n} follower" : "%{n} followers", { n: lists.followers.length }) : t(lists.friends.length === 1 ? "%{n} buddy" : "%{n} buddies", { n: lists.friends.length });
  const loading = followers.isPending || friends.isPending;
  const rows = lists[tab];
  return (
    <>
      <Screen options={{ title: username ? `@${username}` : "", headerTitleAlign: "center" }} />
      <div className="page stack">
        <Segmented<Tab> label={t("Show")} value={tab} onChange={setTab} options={tabs.map((k) => ({ value: k, label: label(k) }))} />
        {loading ? <SkeletonList rows={4} /> : rows.length ? (
          <ul className="list list--cards">{rows.map((u) => <li key={u.user_id}><UserRow user={u} href={`/users/${u.username}`} follow={u.user_id !== userId} /></li>)}</ul>
        ) : <Empty title={tab === "mutual" ? "No friends in common yet." : tab === "followers" ? "No followers yet." : "Not following anyone yet."} />}
      </div>
    </>
  );
}
