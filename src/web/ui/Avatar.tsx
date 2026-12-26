import { useAvatar } from "@/api/users/avatars";

/** A user's photo, or their initials on black, as in the APK. */
export default function Avatar({ userId, size = 50, label }: { userId: string | null | undefined; size?: number; label?: string }) {
  const { data, isPending, isError } = useAvatar(userId ?? null);
  const style = { width: size, height: size, fontSize: Math.round(size / 2.4) };
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  if (isPending && userId) return <span className="avatar skeleton" style={style} {...a11y} />;
  if (data?.avatar) {
    return (
      <span className="avatar" style={style} {...a11y}>
        <img src={data.avatar} alt="" width={size} height={size} loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span className="avatar" style={style} {...a11y}>
      {isError ? <i className="fa-solid fa-user" aria-hidden="true" /> : (data?.placeholder ?? "")}
    </span>
  );
}
