/**
 * Loading placeholders, one shape per kind of screen (as in LMAB). They use the real screens' classes,
 * so the content replaces them without a jump. No words, no data and no browser needed: the same ones
 * are written into each page's HTML at build time (src/layouts/AppPage.astro) for the first paint.
 */
import { menuOn } from "./menuOn";
import type { ReactNode } from "react";

type Kind = "today" | "explore" | "calendar" | "me" | "profile" | "menu" | "tallies" | "detail" | "drink" | "form" | "step" | "list";

/** Which shape an address loads as. Add a line here when a new screen isn't a plain list. */
function kindOf(pathname: string): Kind {
  const s = pathname.split("/").filter((x) => x && !x.startsWith("("));
  const last = s.at(-1) ?? "";
  if (!s.length) return "today";
  if (s[0] === "check-in" || s[0] === "invite-out" || s[0] === "welcome") return "step";
  if (last === "new" || last === "edit" || last.startsWith("edit-") || last.startsWith("new-") || last === "password" || pathname === "/settings/profile") return "form";
  if (s[0] === "explore") return "explore";
  if (s[0] === "calendar") return "calendar";
  if (last === "relationships") return "list";
  if (s[0] === "me") return "me";
  if (s[0] === "invite" || ((s[0] === "users" && s.length === 2) || (s[0].startsWith("@") && s.length === 1))) return "profile";
  if (pathname === "/stats") return "tallies";
  if (s[0] === "settings") return last === "review" || last === "stopped" || last === "editors" ? "list" : "menu";
  if (s[0] === "drinks" && s.length === 2) return "drink";
  if (["places", "crawls"].includes(s[0]) && s.length === 2) return "detail";
  return "list";
}
const TABS = ["/", "/explore", "/calendar", "/me"];

/** A grey bar standing in for a line of text; `w` is its width in %. */
const Bar = ({ w, strong }: { w: number; strong?: boolean }) => <span className={`sk sk-bar${strong ? " sk-strong" : ""}`} style={{ width: `${w}%` }} />;
const Box = ({ h, w = "100%", round }: { h: number; w?: number | string; round?: boolean }) => <span className="sk sk-box" style={{ height: h, width: w, borderRadius: round ? "50%" : undefined }} />;
// Widths vary per row so the list reads as text, not as a grid of identical blocks.
const W = [62, 48, 74, 55, 68, 44, 58];
const times = (n: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i));

export const SkRows = ({ rows }: { rows: number }) => (
  <ul className="list list--cards list--panel">
    {times(rows, (i) => (
      <li key={i}><div className="item"><Box h={44} w={44} /><span className="item-body sk-lines"><Bar w={W[i % W.length]} strong /><Bar w={W[(i + 3) % W.length] - 15} /></span></div></li>
    ))}
  </ul>
);
/** Explore's places, where they open as a map. In `Skeleton` the list follows, and app.css shows one or the other (see AppPage.astro). */
export const SkMap = ({ only }: { only?: boolean }) => <div className={`sk-map${only ? " sk-map--only" : ""}`} />;
const Lines = ({ n = 3 }: { n?: number }) => <div className="card sk-lines">{times(n, (i) => <Bar key={i} w={W[i % W.length] + (i ? 10 : -20)} strong={!i} />)}</div>;

const BODY: Record<Kind, () => ReactNode> = {
  today: () => (
    <div className="page today">
      <div className="life"><Box h={46} /><p>{"\u00a0"}</p></div>
      <div className="today-glass"><Box h={22} w={80} /><div className="today-where"><Box h={42} w={160} /></div><Box h={122} w={122} round /></div>
      <div className="today-go"><Box h={55} /></div>
    </div>
  ),
  step: () => (
    <div className="page flow step step--list picker">
      <div className="step-title"><Box h={26} w={180} /></div>
      <div className="steps"><Box h={100} w={100} round /><Box h={70} w={70} round /><Box h={60} w={60} round /></div>
      <div className="step-body"><div className="sk-lines sk-mid"><Box h={24} w={220} /></div><Box h={56} /><SkRows rows={4} /></div>
    </div>
  ),
  explore: () => (
    <div className="page page--wide explore picker slab">
      <div className="explore-search"><Box h={56} /></div>
      <div className="explore-bar"><Box h={44} /></div>
      <SkMap />
      <SkRows rows={7} />
    </div>
  ),
  calendar: () => (
    <>
      <div className="cal-head">
        <div className="cal-bar"><div className="cal-nav page page--wide sk-mid"><Bar w={35} strong /></div></div>
        <div className="page page--wide"><div className="sk-week">{times(7, (i) => <Box key={i} h={56} />)}</div></div>
      </div>
      <div className="page page--wide cal"><div className="split"><div className="stack"><Lines /><Lines /></div><aside className="stack"><div className="grid grid--2 cal-totals"><Box h={90} /><Box h={90} /></div></aside></div></div>
    </>
  ),
  me: () => (
    <div className="page page--wide page--me">
      <div className="split split--profile">
        <aside className="stack"><div className="me-head"><div className="me-top" /><div className="me-photo"><Box h={56} w={56} round /><Box h={136} w={136} round /><Box h={56} w={56} round /></div><Bar w={45} strong /><Bar w={28} /></div><Box h={52} /></aside>
        <div className="stack"><Box h={320} /><Lines /></div>
      </div>
    </div>
  ),
  // Laid out as Me is, without the two round buttons.
  profile: () => (
    <div className="page page--wide page--me page--them">
      <div className="split split--profile">
        <aside className="stack"><div className="me-head"><div className="me-top" /><div className="me-photo"><Box h={136} w={136} round /></div><Bar w={45} strong /><Bar w={28} /></div><Box h={52} /></aside>
        <div className="stack"><Lines n={2} /></div>
      </div>
    </div>
  ),
  menu: () => (
    <div className="page stack menu-page">
      {times(3, (g) => (
        <section key={g} className="menu-group">
          <h2 className="menu-group-title sk-lines sk-mid"><Bar w={18} /></h2>
          <ul className="menu">{times(3 - (g % 2), (i) => <li key={i}><div className="menu-row"><Box h={32} w={32} /><span className="menu-text"><Bar w={W[(i + g) % W.length]} /></span></div></li>)}</ul>
        </section>
      ))}
    </div>
  ),
  tallies: () => (
    <div className="page page--wide">
      <div className="grid grid--2 tallies">
        {times(2, (g) => <section key={g}><h2><Bar w={24} /></h2><div className="tally tally--wide"><Bar w={48} /><Bar w={62} strong /><Box h={10} /></div>{times(2, (i) => <div key={i} className="tally"><Bar w={80} /><Bar w={36} strong /></div>)}</section>)}
      </div>
    </div>
  ),
  detail: () => (
    <>
      <div className="dt-hero"><div className="dt-media" /></div>
      <div className="page page--wide place"><div className="sk-lines sk-mid"><Bar w={55} strong /><Bar w={35} /><Bar w={48} /></div><Box h={61} /><Lines /><Lines n={4} /></div>
    </>
  ),
  drink: () => (
    <>
      <div className="dt-bare" />
      <div className="page page--wide place"><div className="sk-lines sk-mid"><Bar w={55} strong /><Bar w={35} /><Bar w={48} /></div><Lines /><SkRows rows={4} /></div>
    </>
  ),
  form: () => (
    <div className="page stack">
      {times(4, (i) => <div key={i} className="sk-lines"><Bar w={22} /><Box h={52} /></div>)}
      <Box h={52} />
    </div>
  ),
  list: () => <div className="page page--wide"><SkRows rows={6} /></div>,
};

function Body({ path }: { path: string }) {
  const kind = kindOf(path);
  return BODY[kind]();
}

/** The screen's own top bar, for the ones that have one. */
function Top({ path }: { path: string }) {
  if (["explore", "calendar", "me", "profile", "detail", "drink"].includes(kindOf(path))) return null;
  return <header className="topbar" data-align="center" data-shadow="false" style={{ background: "var(--bg)" }}><div className="topbar-side" /><div className="topbar-title sk-mid"><Bar w={45} strong /></div><div className="topbar-side" /></header>;
}

/**
 * `part`: "body" under a header already drawn, "screen" with its header, "app" with the menu too.
 */
export default function Skeleton({ path, part = "body", label = "Loading" }: { path: string; part?: "body" | "screen" | "app"; label?: string }) {
  const inner = (
    <div className="skel" aria-busy="true">
      <span className="sr-only" role="status">{label}</span>
      <div aria-hidden="true">{part === "body" ? null : <Top path={path} />}<Body path={path} /></div>
    </div>
  );
  if (part !== "app") return inner;
  const withMenu = menuOn(path);
  return (
    <div className="shell">
      <div className="nav" data-hidden={!withMenu} aria-hidden="true">
        <span className="nav-brand" />
        <ul className="nav-list">{TABS.map((p) => <li key={p}><span className="nav-item"><span className="nav-icon"><Box h={24} w={24} round /></span></span></li>)}</ul>
      </div>
      <div className={`shell-main ${withMenu ? "has-bottombar" : ""}`}>{inner}</div>
    </div>
  );
}
