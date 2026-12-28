import { useMemo, type ReactNode } from "react";
import { format, isToday, isYesterday, subMonths } from "date-fns";
import { fr } from "date-fns/locale";
import { useUserVisitListByPeriod } from "@/api/visits";
import useStrings from "@/constants/strings";
import { Link } from "../router";
import { nf, t } from "./i18n";

const MAX = 5;

/** The last days out, from this month and the one before: places, drinks and units. Your own open their day in the Calendar;
 *  someone else's are only read (and leave out their private visits: the server does). */
export default function RecentDays({ userId, own = true }: { userId: string; own?: boolean }) {
  const { language } = useStrings();
  const locale = language === "fr" ? fr : undefined;
  // The Calendar's own monthly lists, so they're often on the phone already.
  const now = new Date();
  const { data: month } = useUserVisitListByPeriod(userId, now, "month");
  const { data: before } = useUserVisitListByPeriod(userId, subMonths(now, 1), "month");
  const days = useMemo(() => {
    const byDay = new Map<string, any[]>();
    for (const v of [...(before?.visits ?? []), ...(month?.visits ?? [])]) {
      const key = format(new Date(v.timestamp), "yyyy-MM-dd");
      byDay.set(key, [...(byDay.get(key) ?? []), v]);
    }
    return [...byDay].sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, MAX).map(([key, visits]) => ({
      key,
      at: new Date(`${key}T12:00:00`),
      places: new Set(visits.map((v) => v.location?.id)).size,
      drinks: visits.reduce((n, v) => n + (v.drinks?.length ?? 0), 0),
      units: visits.reduce((n, v) => n + (v.totalUnits ?? 0), 0),
    }));
  }, [month, before]);
  // Both months first, or the older days would show up and then be pushed down.
  if (!month || !before || !days.length) return null;
  return (
    <section className="recent" aria-labelledby="recent-title">
      <h2 id="recent-title">{t("Recent activity")}</h2>
      <ul>
        {days.map((d) => (
          <li key={d.key}>
            <Row href={own ? `/calendar?day=${d.key}` : undefined}>
              <time className="visit-row-time" dateTime={d.key}><b>{format(d.at, "d")}</b>{format(d.at, "MMM", { locale })}</time>
              <span className="visit-row-body">
                <span className="visit-row-name recent-day">{isToday(d.at) ? t("Today") : isYesterday(d.at) ? t("Yesterday") : format(d.at, "EEEE", { locale })}</span>
                <span className="visit-row-sub">{d.places === 1 ? t("1 place") : t("%{n} places", { n: d.places })} • {d.drinks === 1 ? t("1 drink") : t("%{n} drinks", { n: d.drinks })}</span>
              </span>
              <span className="visit-row-time recent-units"><b>{nf(Math.round(d.units * 10) / 10)}</b>{t("units")}</span>
            </Row>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({ href, children }: { href?: string; children: ReactNode }) {
  return href ? <Link href={href} className="visit-row">{children}</Link> : <div className="visit-row">{children}</div>;
}
