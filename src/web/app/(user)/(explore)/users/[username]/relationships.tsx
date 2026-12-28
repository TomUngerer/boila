import { useMemo, useState } from "react";
import { useUserRelationships } from "@/api/friends";
import { normalizeString } from "@/helpers/normalizeString";
import { useAuth } from "@/providers/AuthProvider";
import { Screen, useLocalSearchParams } from "../../../../../router";
import { SearchInput, Segmented } from "../../../../../ui/Field";
import { UserRow } from "../../../../../ui/rows";
import { Empty, SkeletonList } from "../../../../../ui/State";
import { useAboveKeyboard } from "../../../../../ui/aboveKeyboard";
import { t } from "../../../../../ui/i18n";

type Tab = "mutual" | "followers" | "friends";

/** More people than fit on a screen: a search box appears. */
const SEARCH_FROM = 9;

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
  const [query, setQuery] = useState("");
  const searchBox = useAboveKeyboard();
  const loading = followers.isPending || friends.isPending || mine.isPending;
  const n = (k: Tab) => loading ? "–" : lists[k].length;
  const label = (k: Tab) => k === "mutual" ? t("%{n} mutual", { n: n("mutual") }) : k === "followers" ? t(lists.followers.length === 1 ? "%{n} follower" : "%{n} followers", { n: n("followers") }) : t(lists.friends.length === 1 ? "%{n} buddy" : "%{n} buddies", { n: n("friends") });
  // Any list that long, so the box stays put when you change tab.
  const search = !loading && (!!query || tabs.some((k) => lists[k].length >= SEARCH_FROM));
  const find = search ? normalizeString(query) : "";
  const rows = find ? lists[tab].filter(({ user: u }) => [u.username, u.f_name, u.l_name, `${u.f_name} ${u.l_name}`].some((x) => normalizeString(x ?? "").includes(find))) : lists[tab];
  return (
    <>
      <Screen options={{ title: username ? `@${username}` : "", headerTitleAlign: "center", headerStyle: { backgroundColor: "var(--bg)" }, headerShadowVisible: false }} />
      <div className="page picker slab people" data-search={search || undefined}>
        {search ? <div className="people-search" ref={searchBox}><SearchInput value={query} onChange={setQuery} placeholder={t("Name or username")} label={t("Search people")} /></div> : null}
        <Segmented<Tab> label={t("Show")} value={tab} onChange={setTab} options={tabs.map((k) => ({ value: k, label: label(k) }))} />
        {loading ? <SkeletonList rows={4} /> : rows.length ? (
          <ul className="list list--cards">{rows.map((u) => <li key={u.user_id}><UserRow user={u.user} href={`/users/${u.user.username}`} follow={u.user_id !== userId} /></li>)}</ul>
        ) : <Empty title={find ? t("No one goes by that name.") : tab === "mutual" ? t("No buddies in common yet.") : tab === "followers" ? t("No followers yet.") : t("No buddies yet.")} />}
      </div>
    </>
  );
}
