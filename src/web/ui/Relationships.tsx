import { useMemo, useState } from "react";
import { useBuddies } from "@/api/friends";
import { normalizeString } from "@/helpers/normalizeString";
import { useAuth } from "@/providers/AuthProvider";
import { Screen } from "../router";
import { SearchInput, Segmented } from "./Field";
import { ButtonLink } from "./Button";
import { UserRow } from "./rows";
import { SayN, SkPeople } from "./Skeleton";
import { Empty } from "./State";
import { useAboveKeyboard } from "./aboveKeyboard";
import { single, t } from "./i18n";

type Tab = "mutual" | "asked" | "friends";

/** More people than fit on a screen: a search box appears. */
const SEARCH_FROM = 9;

/** Yours: your buddies, and the requests either way. Someone else's: the buddies you share, and the rest. */
export default function Relationships({ id, title, type }: { id: string; title: string; type?: string }) {
  const { userId } = useAuth();
  const theirs = useBuddies(id);
  const mine = useBuddies(userId);
  const isMe = userId === id;
  const lists = useMemo(() => {
    const known = new Set(mine.buddies.map((p) => p.user_id));
    return { mutual: isMe ? [] : theirs.buddies.filter((p) => known.has(p.user_id)), asked: isMe ? [...mine.asked, ...mine.sent] : [], friends: isMe ? mine.buddies : theirs.buddies.filter((p) => !known.has(p.user_id)) };
  }, [theirs.buddies, mine.buddies, mine.asked, mine.sent, isMe]);
  const tabs: Tab[] = isMe ? ["friends", "asked"] : ["mutual", "friends"];
  const [tab, setTab] = useState<Tab>(type === "asked" && isMe ? "asked" : type === "friends" || isMe ? "friends" : tabs[0]);
  const [query, setQuery] = useState("");
  const searchBox = useAboveKeyboard();
  const loading = theirs.isPending || mine.isPending;
  const n = (k: Tab) => lists[k].length;
  const label = (k: Tab) => loading ? <SayN en={k === "mutual" ? "%{n} mutual" : k === "asked" ? "%{n} requests" : "%{n} mates"} w={12} /> : k === "mutual" ? t("%{n} mutual", { n: n("mutual") }) : k === "asked" ? t(lists.asked.length === 1 ? "%{n} request" : "%{n} requests", { n: n("asked") }) : t(lists.friends.length === 1 ? "%{n} mate" : "%{n} mates", { n: n("friends") });
  // Any list that long, so the box stays put when you change tab.
  const search = !loading && (!!query || tabs.some((k) => lists[k].length >= SEARCH_FROM));
  const find = search ? normalizeString(query) : "";
  const rows = find ? lists[tab].filter(({ user: u }) => [u.username, u.f_name, u.l_name, `${u.f_name} ${u.l_name}`].some((x) => normalizeString(x ?? "").includes(find))) : lists[tab];
  return (
    <>
      <Screen options={{ title, headerTitleAlign: "center", headerStyle: { backgroundColor: "var(--bg)" }, headerShadowVisible: false }} />
      <div className="page picker slab people" data-search={search || undefined}>
        {search ? <div className="people-search" ref={searchBox}><SearchInput value={query} onChange={setQuery} placeholder={t("Name or username")} label={t("Search people")} /></div> : null}
        <Segmented<Tab> label={t("Show")} value={tab} onChange={setTab} options={tabs.map((k) => ({ value: k, label: label(k) }))} />
        {loading ? <div className="skel" aria-hidden="true"><SkPeople /></div> : rows.length ? (
          <ul className="list list--cards">{rows.map((u) => <li key={u.user_id}><UserRow user={u.user} href={`/@${u.user.username}`} follow={u.user_id !== userId} /></li>)}</ul>
        ) : <Empty title={find ? t("No one goes by that name.") : tab === "mutual" ? t("No mates in common yet.") : tab === "asked" ? t("No requests.") : t("No mates yet.")}
          action={isMe && !find && tab === "friends" ? <div className="stack empty-ways"><ButtonLink href="/invite">{t("Invite friends")}</ButtonLink><ButtonLink href="/explore?tab=people" variant="light">{t("Find people")}</ButtonLink></div> : undefined}>
          {isMe && !find && tab === "friends" ? t("Invite someone, or find them by name in Explore.") : null}
        </Empty>}
      </div>
    </>
  );
}
