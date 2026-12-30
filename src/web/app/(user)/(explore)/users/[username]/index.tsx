import { useUser } from "@/api/users";
import { useFriendRelationship } from "@/api/friends";
import { useAuth } from "@/providers/AuthProvider";
import { Link, Screen, useLocalSearchParams } from "../../../../../router";
import { Empty, Loading } from "../../../../../ui/State";
import { Favourites, ProfileHeader, UserTotals } from "../../../../../ui/profile";
import CapPile from "../../../../../ui/CapPile";
import Icon from "../../../../../ui/Icon";
import RecentDays from "../../../../../ui/RecentDays";
import { t } from "../../../../../ui/i18n";

/** Someone's profile. */
export default function UserPage() {
  const { userId } = useAuth();
  const { username, ponsh } = useLocalSearchParams<{ username: string; ponsh?: string }>();
  const { data: user, isPending, isError } = useUser(username ?? null, ponsh);
  return (
    <>
      <Screen options={{ title: username ? `@${user?.username ?? username}` : "", headerShown: isError }} />
      {isError ? <div className="page"><Empty title={t("No one goes by that name.")} action={<Link href="/explore?tab=people" className="btn btn--small">{t("Find people")}</Link>} /></div>
        : isPending || !user ? <Loading /> : (
        <div className="page page--wide page--me page--them slab">
          <div className="split split--profile">
            <aside><ProfileHeader user={user} code={user.invites ? ponsh : undefined} /></aside>
            <div className="stack">
              <Nights id={user.user_id} own={user.user_id === userId} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Their nights are for their buddies: the server sends nothing to anyone else (convex/lib/buddies.ts). */
function Nights({ id, own }: { id: string; own: boolean }) {
  const { state, isPending } = useFriendRelationship(id);
  const known = own || state === "buddies";
  return (
    <>
      {known ? <UserTotals userId={id} /> : null}
      <CapPile userId={id} own={own} />
      <Favourites userId={id} />
      {known ? <RecentDays userId={id} own={own} /> : isPending ? null : <p className="buddies-only"><Icon name="lock" size={14} /> {t("Only their mates can see their nights out.")}</p>}
    </>
  );
}
