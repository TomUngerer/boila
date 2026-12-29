import { useState } from "react";
import { useCaps } from "@/api/caps";
import { useIsAdmin } from "@/api/me";
import { CAPS, COLOURS, type CapFor } from "../../../convex/lib/caps";
import Cap from "./Cap";
import PressButton from "./PressButton";
import Sheet from "./Sheet";
import { useCanEdit } from "./editing";
import { nf, t } from "./i18n";

const SHOWN = 11;
const FOR: [CapFor, string][] = [["place", "A place added or corrected"], ["drink", "A drink added or corrected"], ["menu", "What a place serves"]];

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
            <span className="cap-heap">{caps.slice(0, SHOWN).map((c, i) => <span key={i} style={{ marginTop: (i * 7) % 10 }}><Cap colour={c.colour} print={c.what} size={46} turn={((i * 37) % 50) - 25} /></span>)}</span>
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
