import { useUser } from "@/api/users";
import { useAuth } from "@/providers/AuthProvider";
import { Link, Screen, useLocalSearchParams } from "../../../../../router";
import { Empty, Loading } from "../../../../../ui/State";
import { Favourites, ProfileHeader, UserTotals } from "../../../../../ui/profile";
import RecentDays from "../../../../../ui/RecentDays";
import { t } from "../../../../../ui/i18n";

/** Someone's profile. */
export default function UserPage() {
  const { userId } = useAuth();
  const { username } = useLocalSearchParams<{ username: string }>();
  const { data: user, isPending, isError } = useUser(username ?? null);
  return (
    <>
      <Screen options={{ title: username ? `@${username}` : "", headerShown: !user }} />
      {isError ? <div className="page"><Empty title={t("No one goes by that name.")} action={<Link href="/explore?tab=people" className="btn btn--small">{t("Find people")}</Link>} /></div>
        : isPending || !user ? <Loading /> : (
        <div className="page page--wide page--me page--them slab">
          <div className="split split--profile">
            <aside><ProfileHeader user={user} /></aside>
            <div className="stack">
              <UserTotals userId={user.user_id} />
              <Favourites userId={user.user_id} />
              <RecentDays userId={user.user_id} own={user.user_id === userId} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
