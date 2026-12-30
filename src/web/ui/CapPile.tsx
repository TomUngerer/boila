import { useCallback, useState } from "react";
import { useCaps } from "@/api/caps";
import { useIsAdmin } from "@/api/me";
import { CAPS, COLOURS, type CapColour, type CapFor } from "../../../convex/lib/caps";
import Cap from "./Cap";
import PressButton from "./PressButton";
import Sheet from "./Sheet";
import { useCanEdit } from "./editing";
import { nf, t } from "./i18n";

/** In a row: how wide one is, and how far the next one lies from it. */
const SIZE = 46, STEP = 34;
/** How many of one colour its stack shows; the number under it says them all. */
const TALL = 10;
const FOR: [CapFor, string][] = [["place", "A place added or corrected"], ["drink", "A drink added or corrected"], ["menu", "What a place serves"]];

/** In a row, newest first, as long as there's room for them all; then in stacks, one for each colour, like poker chips. */
function Pile({ caps }: { caps: { colour: CapColour; what: CapFor }[] }) {
  const [room, setRoom] = useState(0);
  const watch = useCallback((el: HTMLSpanElement | null) => {
    if (!el) return;
    setRoom(el.clientWidth); // before it's drawn
    const o = new ResizeObserver(() => setRoom(el.clientWidth));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const stacks = COLOURS.map((colour) => ({ colour, held: caps.filter((c) => c.colour === colour) })).filter((x) => x.held.length);
  return (
    <span ref={watch} className="cap-room" aria-hidden="true">
      {!room ? null : SIZE + STEP * (caps.length - 1) <= room ? (
        <span className="cap-row">{caps.map((c, i) => <span key={i} style={{ width: STEP, marginTop: (i * 7) % 10 }}><Cap colour={c.colour} print={c.what} size={SIZE} turn={((i * 37) % 50) - 25} /></span>)}</span>
      ) : (
        <span className="cap-stacks">
          {stacks.map(({ colour, held }) => (
            <span key={colour} className="cap-stack">
              <span>{held.slice(0, TALL).reverse().map((c, i) => <span key={i} style={{ translate: `${((i * 5 + colour.length) % 4) - 1.5}px 0` }}><Cap colour={colour} print={c.what} size={SIZE} turn={36} /></span>)}</span>
              <b>{nf(held.length)}</b>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/** The pile on a profile. Someone with none has no pile; on your own, it says how to start one. */
export default function CapPile({ userId, own }: { userId: string; own?: boolean }) {
  const { data: caps } = useCaps(userId);
  const { data: isAdmin } = useIsAdmin();
  const canEdit = useCanEdit();
  const [open, setOpen] = useState(false);
  // An admin's own changes aren't reviewed, so they earn none; nor does someone who can't edit.
  if (!caps || (!caps.length && !(own && canEdit && isAdmin === false))) return null;
  const points = caps.reduce((n, c) => n + CAPS[c.colour], 0);
  return (
    <>
      <PressButton className="card cap-pile" onClick={() => setOpen(true)}>
        {caps.length ? (
          <>
            <Pile caps={caps} />
            <span className="cap-points"><b>{nf(points)}</b> {t(points === 1 ? "point" : "points")}</span>
            <span className="sr-only">{t(caps.length === 1 ? "%{n} bottle cap" : "%{n} bottle caps", { n: caps.length })}</span>
          </>
        ) : (
          <>
            <Cap colour="gold" print="place" size={46} />
            <span className="cap-start"><b>{t("Collect bottle caps")}</b><span className="muted">{t("Add or correct places and drinks")}</span></span>
          </>
        )}
      </PressButton>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("Bottle caps")}>
        <p>{t("You earn one when a place or drink you add or correct is approved. The more useful it is, the more it's worth.")}</p>
        <ul className="cap-list">
          {COLOURS.map((c) => {
            const n = caps.filter((x) => x.colour === c).length;
            return (
              <li key={c} data-none={!n || undefined}>
                <Cap colour={c} print={CAPS[c]} size={52} />
                <span aria-hidden="true">× {n}</span>
                <span className="sr-only">{t(CAPS[c] === 1 ? "Worth %{p} point: %{n}" : "Worth %{p} points: %{n}", { p: CAPS[c], n })}</span>
              </li>
            );
          })}
        </ul>
        <ul className="cap-key">{FOR.map(([what, words]) => <li key={what}><Cap colour="white" print={what} size={34} /> {t(words)}</li>)}</ul>
      </Sheet>
    </>
  );
}
