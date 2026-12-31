import { useCallback, useState } from "react";
import { useCaps, useIsEditor } from "@/api/caps";
import { useSetEditor } from "@/api/edits";
import { useIsAdmin } from "@/api/me";
import { CAPS, COLOURS, EDITOR_POINTS, INVITE_CAPS, type CapColour, type CapFor } from "../../../convex/lib/caps";
import BoilaCap from "./BoilaCap";
import Button from "./Button";
import Cap from "./Cap";
import PressButton from "./PressButton";
import Sheet from "./Sheet";
import { useCanEdit } from "./editing";
import { friendlyError } from "./errors";
import { nf, t } from "./i18n";
import { toast } from "./toast";

/** In a row: how wide one is, and how far the next one lies from it. */
const SIZE = 46, STEP = 34;
/** How many of one colour its stack shows; the number under it says them all. */
const TALL = 10;
const FOR: [CapFor, string][] = [["place", "A place added or corrected"], ["drink", "A drink added or corrected"], ["menu", "What a place serves"], ["invite", "Someone who joined with your link"], ["visit", "A bar you went to for the first time"]];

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

/** Admins, on someone's profile: give them the Boilà cap, or take it back. */
function GiveCap({ userId, editor }: { userId: string; editor: boolean }) {
  const set = useSetEditor();
  const run = async () => {
    try {
      await set.mutateAsync({ user: userId, editor: !editor });
      toast(t(editor ? "Taken back. They haven't been told." : "Given. They'll be told."));
    } catch (e) {
      toast(friendlyError(e, t("Couldn't save. Try again.")), "error");
    }
  };
  return <Button variant="light" loading={set.isPending} onClick={run}>{t(editor ? "Take the Boilà cap back" : "Give the Boilà cap")}</Button>;
}

/** The pile on a profile. Someone with none has no pile; on your own, it says how to start one. */
export default function CapPile({ userId, own }: { userId: string; own?: boolean }) {
  const { data: caps } = useCaps(userId);
  const { data: editor = false } = useIsEditor(userId);
  const { data: isAdmin } = useIsAdmin();
  const canEdit = useCanEdit();
  const [open, setOpen] = useState(false);
  // An admin's own changes aren't reviewed, so they earn none; nor does someone who can't edit.
  if (!caps || (!caps.length && !editor && !(own ? canEdit && isAdmin === false : isAdmin))) return null;
  const points = caps.reduce((n, c) => n + CAPS[c.colour], 0);
  return (
    <>
      <PressButton className="card cap-pile" onClick={() => setOpen(true)}>
        {caps.length ? (
          <>
            <Pile caps={caps} />
            {editor ? <BoilaCap size={SIZE} /> : null}
            <span className="cap-points"><b>{nf(points)}</b> {t(points === 1 ? "point" : "points")}</span>
            <span className="sr-only">{t(caps.length === 1 ? "%{n} bottle cap" : "%{n} bottle caps", { n: caps.length })}{editor ? `, ${t("The Boilà cap")}` : ""}</span>
          </>
        ) : editor ? (
          <>
            <BoilaCap size={46} />
            <span className="cap-start"><b>{t("The Boilà cap")}</b><span className="muted">{t(own ? "Your corrections go live straight away" : "Their corrections go live straight away")}</span></span>
          </>
        ) : (
          <>
            <Cap colour="gold" print="place" size={46} />
            <span className="cap-start"><b>{t(own ? "Collect bottle caps" : "No bottle caps yet")}</b><span className="muted">{t(own ? "Add or correct places and drinks" : "Give the Boilà cap")}</span></span>
          </>
        )}
      </PressButton>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("Bottle caps")}>
        <p>{t("You earn one when a place or drink you add or correct is approved. The more useful it is, the more it's worth.")} {t("Someone who joins with your invite link earns you %{n}.", { n: INVITE_CAPS.n })} {t("Your first time in each bar earns you one too, whatever you have there.")}</p>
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
        <p className="cap-boila">
          <BoilaCap size={52} />
          <span className="cap-start"><b>{t("The Boilà cap")}</b><span className="muted">{editor ? t(own ? "Your corrections go live straight away" : "Their corrections go live straight away") : t("From %{p} points for places and drinks, we may give you this one: your corrections then go live straight away", { p: EDITOR_POINTS })}</span></span>
        </p>
        {isAdmin && !own ? <GiveCap userId={userId} editor={editor} /> : null}
        <ul className="cap-key">{FOR.map(([what, words]) => <li key={what}><Cap colour="white" print={what} size={34} /> {t(words)}</li>)}</ul>
      </Sheet>
    </>
  );
}
