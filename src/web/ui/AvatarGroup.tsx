import Avatar from "./Avatar";
import { t } from "./i18n";

/** Overlapping avatars, "+3" past `max`. */
export default function AvatarGroup({ userIds, size = 40, max = 6 }: { userIds: string[]; size?: number; max?: number }) {
  if (!userIds?.length) return null;
  const shown = userIds.slice(0, max);
  const more = userIds.length - shown.length;
  return (
    <span className="avatar-stack" aria-label={userIds.length === 1 ? t("1 person") : t("%{n} people", { n: userIds.length })} role="img">
      {shown.map((id) => <Avatar key={id} userId={id} size={size} />)}
      {more > 0 ? <span className="avatar" style={{ width: size, height: size, fontSize: Math.round(size / 2.4), background: "var(--line)", color: "var(--ink)" }}>+{more}</span> : null}
    </span>
  );
}
