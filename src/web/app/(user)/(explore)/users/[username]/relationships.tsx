import { useUser } from "@/api/users";
import { useAuth } from "@/providers/AuthProvider";
import { Link, Redirect, Screen, useLocalSearchParams } from "../../../../../router";
import Relationships from "../../../../../ui/Relationships";
import { Empty, Loading } from "../../../../../ui/State";
import { t } from "../../../../../ui/i18n";

/** Someone else's followers and buddies. Yours are at /me/relationships. */
export default function UserRelationships() {
  const { userId } = useAuth();
  const { username, type } = useLocalSearchParams<{ username: string; type?: string }>();
  const { data: user, isPending, isError } = useUser(username ?? null);
  const title = username ? `@${username}` : "";
  if (user && user.user_id === userId) return <Redirect href={`/me/relationships${type ? `?type=${encodeURIComponent(type)}` : ""}`} />;
  if (user) return <Relationships id={user.user_id} title={title} type={type} />;
  return (
    <>
      <Screen options={{ title, headerTitleAlign: "center", headerStyle: { backgroundColor: "var(--bg)" }, headerShadowVisible: false }} />
      {isPending && !isError ? <Loading /> : <div className="page"><Empty title={t("No one goes by that name.")} action={<Link href="/explore?tab=people" className="btn btn--small">{t("Find people")}</Link>} /></div>}
    </>
  );
}
