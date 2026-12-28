import { useState } from "react";
import { useFriendsOut } from "@/api/visits";
import { plansShown, useJoin, useOutings } from "@/api/outings";
import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";
import { useAuth } from "@/providers/AuthProvider";
import { Link } from "../router";
import Avatar from "./Avatar";
import PressButton from "./PressButton";
import { friendlyError } from "./errors";
import { t } from "./i18n";
import { toast } from "./toast";

/** "35 min", "2 h": how long they've been there. */
function since(at: any) {
  const min = Math.max(1, Math.round((Date.now() - new Date(at).getTime()) / 60_000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h`;
}

/** Your buddies who are out right now, and where: one tap to their bar. `except`: whoever is with you already. `at`: the bar you're in. */
export default function FriendsOut({ except = [], at, max = 3 }: { except?: string[]; at?: any; max?: number }) {
  const { data: outings } = useOutings();
  const goingTo = outings?.plans.find((p) => p.going)?.host_id;
  const { userId } = useAuth();
  const { data: out = [] } = useFriendsOut(userId);
  // Whoever has a card above (Outings.tsx) isn't listed twice.
  const cards = plansShown(outings?.plans, at).map((p) => p.host_id);
  const data = out.filter((f) => !except.includes(String(f.user_id)) && !cards.includes(f.user_id));
  const [all, setAll] = useState(false);
  if (!data.length) return null;
  // A few at most, so what's below stays in sight.
  const shown = all || data.length <= max + 1 ? data : data.slice(0, max);
  return (
    <section className="recent out-now" aria-labelledby="out-now-title">
      <h2 id="out-now-title"><span className="out-now-dot" aria-hidden="true" /> {t("Mates out now")}</h2>
      <ul>
        {shown.map((f) => (
          <li key={f.user_id}>
            <div className="visit-row">
              <Link href={`/places/${f.location.id}`} className="out-now-go">
                <span className="visit-row-time"><Avatar userId={f.user_id} size={36} /></span>
                <span className="visit-row-body">
                  <span className="visit-row-name">{f.location.name}</span>
                  <span className="visit-row-sub">@{f.username} · {since(f.since)}</span>
                </span>
              </Link>
              {Number(f.location.id) === Number(at) || f.location.id === LOCATION_HOME_ID || f.location.id === LOCATION_AWAY_ID ? null : <Join id={f.user_id} on={goingTo === f.user_id} />}
            </div>
          </li>
        ))}
        {shown.length < data.length ? <li><button type="button" className="visit-row out-now-more" onClick={() => setAll(true)}>{t("Show all %{n}", { n: data.length })}</button></li> : null}
      </ul>
    </section>
  );
}

/** "I'm coming": they're told, and Today shows the way there. */
function Join({ id, on }: { id: string; on: boolean }) {
  const join = useJoin();
  const go = async () => {
    try { await join.mutateAsync(id); toast(t("They know you're coming"), "success"); }
    catch (e) { toast(friendlyError(e, t("Couldn't send. Try again.")), "error"); }
  };
  return on ? <span className="out-now-join" data-on>{t("on the way")}</span> : <PressButton className="out-now-join" disabled={join.isPending} onClick={go}>{t("Join")}</PressButton>;
}
