/** Pieces shared by the drink, place and profile pages. */
import { useEffect, useRef, type ReactNode } from "react";
import { formatDistance } from "date-fns";
import { fr } from "date-fns/locale";
import { useAttributeByIds } from "@/api/attributes/attributes";
import useStrings from "@/constants/strings";
import { Link, router } from "../router";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { t } from "./i18n";

/** A wide photo with the back arrow and the page's actions floating on it. */
/** Moves the hero's picture at 40% of the scroll speed, so it drifts behind the page. */
function useParallax() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = layer.current;
      if (!el) return;
      const top = el.parentElement!.getBoundingClientRect().top;
      el.style.transform = top < 0 ? `translate3d(0, ${-top * 0.4}px, 0)` : "";
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, []);
  return layer;
}

/** The picture at the top of a drink or place page; `media` replaces the image (the place map). */
export function Hero({ src, media, actions, children }: { src?: string; media?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  const layer = useParallax();
  return (
    <>
      {/* Sticky and zero-height: the buttons ride over the hero, then stay at the top as the page scrolls. */}
      <div className="hero-bar">
        <div className="hero-bar-inner">
          <button type="button" className="icon-btn icon-btn--dark" aria-label={t("Back")} onClick={router.back}><Icon name="arrow-left" /></button>
          <div className="row" style={{ gap: 8 }}>{actions}</div>
        </div>
      </div>
      <div className="hero">
        <div className="hero-layer" ref={layer}>{media ?? <img className="hero-img" src={src} alt="" />}</div>
        {children}
      </div>
    </>
  );
}

/** A round button for the hero bar (been here, edit). */
export function HeroAction({ icon, label, onClick, pressed, tone, disabled }: { icon: string; label: string; onClick: () => void; pressed?: boolean; tone?: "red" | "tint" | "green"; disabled?: boolean }) {
  return (
    <button type="button" className="icon-btn icon-btn--dark" data-tone={pressed ? tone : undefined} aria-label={label} aria-pressed={pressed} title={label} onClick={onClick} disabled={disabled}>
      <Icon name={icon} size={18} />
    </button>
  );
}

/**
 * The top of a drink or place page, as on Me: a picture (map, colour) cut on a slant, a ringed circle on the line and
 * a button either side of it. Back and `actions` stay in the corners as the page scrolls.
 */
export function DetailTop({ media, medal, left, right, actions, kind }: { media?: ReactNode; medal?: ReactNode; left?: ReactNode; right?: ReactNode; actions?: ReactNode; kind?: string }) {
  return (
    <>
      <div className="hero-bar hero-bar--light">
        <div className="hero-bar-inner">
          <button type="button" className="icon-btn icon-btn--dark" aria-label={t("Back")} onClick={router.back}><Icon name="arrow-left" size={18} /></button>
          <div className="row" style={{ gap: 8 }}>{actions}</div>
        </div>
      </div>
      <div className="dt-hero"><div className="dt-media" data-kind={kind}>{media}</div></div>
      <div className="dt-row">{left ?? <span className="dt-act" />}<div className="dt-medal">{medal}</div>{right ?? <span className="dt-act" />}</div>
    </>
  );
}

/** Like / Not for me: a round button with its word underneath. */
export function RoundAction({ icon, text, label, onClick, pressed, tone, disabled }: { icon: string; text: string; label: string; onClick: () => void; pressed?: boolean; tone: "red" | "tint"; disabled?: boolean }) {
  return (
    <button type="button" className="dt-act" data-tone={tone} aria-label={label} aria-pressed={!!pressed} onClick={onClick} disabled={disabled}>
      <span className="me-round"><Icon name={icon} size={22} /></span><span className="dt-word" aria-hidden="true">{text}</span>
    </button>
  );
}

export function Card({ title, icon, children, className = "" }: { title?: ReactNode; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card stack-sm ${className}`}>
      {title ? <h2 className="card-title">{icon}{title}</h2> : null}
      {children}
    </section>
  );
}

/** Big numbers in a row: "Total logs 12 · Unique 5 · Yours 2". */
export function Stats({ items, tight }: { items: { label: ReactNode; value: ReactNode; icon?: ReactNode }[]; tight?: boolean }) {
  return (
    <dl className={tight ? "stats stats--tight" : "stats"}>
      {items.map((s, i) => (
        <div key={i} className="stat">
          {s.icon ? <span className="stat-icon" aria-hidden="true">{s.icon}</span> : null}
          <dt>{s.label}</dt>
          <dd>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Amenity icons linking to every place that has them. */
export function Amenities({ ids }: { ids: number[] }) {
  const { data } = useAttributeByIds(ids ?? []);
  if (!data?.length) return null;
  return (
    <ul className="row-wrap amenities" aria-label={t("Amenities")}>
      {data.map((a: any) => (
        <li key={a.id}>
          <Link href={`/attributes/${a.id}`} className="chip" title={a.description ?? undefined}>
            <i className={`fa-solid fa-${a.icon || "question"}`} aria-hidden="true" /> {t(a.name)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const sizeWord = (ml: number, getString: (k: string) => string, wine?: boolean) =>
  wine ? getString("units.a_glass") : ml === 500 ? getString("units.a_pint") : ml === 425 ? getString("units.a_schooner") : ml === 330 ? getString("units.a_bottle") : ml === 250 ? getString("units.a_half") : `${ml} ml`;

/** "@sam drank a pint at Bar du Port · 2 hours ago". */
export function Activity({ log, wine, showDrink }: { log: any; wine?: boolean; showDrink?: boolean }) {
  const { getString, language } = useStrings();
  const u = log.visit?.user;
  const loc = log.visit?.location;
  return (
    <li className="activity">
      <Avatar userId={u?.user_id} size={40} />
      <p>
        {u ? <Link href={`/users/${u.username}`} className="bold">{u.username}</Link> : t("Someone")} {getString("drink.recent_activities.drank")}{" "}
        <b>{sizeWord(log.ml, getString, wine)}</b>
        {showDrink && log.drink ? <> {/^[aeiouyhéè]/i.test(log.drink.name) && language === "fr" ? "d'" : getString("location.recent_activities.of") + " "}<Link href={`/drinks/${log.drink.id}`} className="bold">{log.drink.name}</Link></> : null}
        {loc ? <> {getString("drink.recent_activities.at")} <Link href={`/locations/${loc.id}`} className="bold">{loc.name}</Link></> : null}
        <span className="activity-time"> · {formatDistance(new Date(log.timestamp), new Date(), { addSuffix: true, locale: language === "fr" ? fr : undefined })}</span>
      </p>
    </li>
  );
}
