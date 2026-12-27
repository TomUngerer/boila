/** Pieces shared by the drink, place and profile pages. */
import { useEffect, useRef, useState, type ReactNode } from "react";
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

/** True once the page has scrolled past `px` (the hero buttons drop their words then). */
function useScrolled(px: number) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(scrollY > px);
    addEventListener("scroll", update, { passive: true });
    update();
    return () => removeEventListener("scroll", update);
  }, [px]);
  return scrolled;
}

/** The picture at the top of a drink or place page; `media` replaces the image (the place map). */
export function Hero({ src, media, actions, children }: { src?: string; media?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  const layer = useParallax();
  const scrolled = useScrolled(24);
  return (
    <>
      {/* Sticky and zero-height: the buttons ride over the hero, then stay at the top as the page scrolls.
          Scrolled, the pills ("J'aime", "Pas pour moi") fold to their icons. */}
      <div className="hero-bar" data-scrolled={scrolled ? "true" : undefined}>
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

/** A round dark button for the hero bar (favourite, dislike, edit). */
/** A hero button. With `text`, it shows a short visible word next to the icon ("J'aime"). */
export function HeroAction({ icon, label, text, onClick, pressed, tone, disabled }: { icon: string; label: string; text?: string; onClick: () => void; pressed?: boolean; tone?: "red" | "tint" | "green"; disabled?: boolean }) {
  return (
    <button type="button" className={`icon-btn icon-btn--dark ${text ? "hero-pill" : ""}`} data-tone={pressed ? tone : undefined} aria-label={label} aria-pressed={pressed} title={label} onClick={onClick} disabled={disabled}>
      <Icon name={icon} size={18} />{text ? <span aria-hidden="true">{text}</span> : null}
    </button>
  );
}

/**
 * A card. `legend`: outlined, with the title sitting on the top border and the icon at
 * its right end ("— Opening hours ———— 🕑 —"), as on the place page.
 */
export function Card({ title, icon, children, className = "", legend }: { title?: ReactNode; icon?: ReactNode; children: ReactNode; className?: string; legend?: boolean }) {
  if (legend) {
    return (
      <section className={`card card--legend stack-sm ${className}`}>
        {title ? <h2 className="legend-title"><span>{title}</span>{icon ? <span className="legend-icon" aria-hidden="true">{icon}</span> : null}</h2> : null}
        {children}
      </section>
    );
  }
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
