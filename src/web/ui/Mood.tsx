import { useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useDeleteWellbeing, useInsertWellbeing, useUpdateWellbeing, useWellbeing } from "@/api/wellbeing";
import { WELLBEING_STATES } from "@/constants/Data";
import { useAuth } from "@/providers/AuthProvider";
import { friendlyError } from "./errors";
import { haptic } from "./haptics";
import { t } from "./i18n";
import { toast } from "./toast";

/**
 * How you felt after `date`'s drinks: one tap on a face saves it (the Calendar, and Today the morning after).
 * `once`: the faces go away when it's saved, so a message says so and can take it back.
 */
export default function Mood({ date, title, className = "", once }: { date: Date; title: string; className?: string; once?: boolean }) {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const key = format(date, "dd/MM/yyyy");
  const { data } = useWellbeing(key);
  const { data: stats, isPlaceholderData } = useUserVisitStatsByPeriod(userId, date, "day");
  const insert = useInsertWellbeing();
  const update = useUpdateWellbeing();
  const remove = useDeleteWellbeing();
  const [tapped, setTapped] = useState<number | null>(null);
  // Saved with that day's units (not the day before's, shown while they load), and over the mood already there.
  const ready = data !== undefined && stats !== undefined && !isPlaceholderData;
  const busy = insert.isPending || update.isPending;
  const history = () => queryClient.invalidateQueries({ queryKey: ["wellbeingHistory", userId] });
  const failed = (e: unknown) => toast(friendlyError(e as Error, t("Couldn't save. Try again.")), "error");
  // Awaited, not in callbacks: by then the faces may be gone, and callbacks with them.
  const undo = async () => { try { await remove.mutateAsync({ date }); history(); } catch (e) { failed(e); } };
  const pick = async (state: number) => {
    if (busy || !ready) return;
    haptic();
    setTapped(state);
    try {
      await (data ? update : insert).mutateAsync({ state, units: stats?.totalUnits || 0, date: key, ...(data && { id: data.id }) });
      history();
      if (once) toast(t("Saved in your Calendar"), "success", { emoji: WELLBEING_STATES.find((s) => s.id === state)?.emoji, action: { label: t("Undo"), run: undo } });
    } catch (e) {
      failed(e);
    }
    setTapped(null);
  };
  const chosen = tapped ?? data?.state;
  return (
    <section className={`feel-box stack-sm ${className}`}>
      <h2 className="feel-title" id="feel">{title}</h2>
      <div className="feel" role="radiogroup" aria-labelledby="feel">
        {WELLBEING_STATES.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={chosen === s.id} className="feel-btn" onClick={() => pick(s.id)} disabled={busy || !ready}>
            <span className="feel-emoji" aria-hidden="true">{s.emoji}</span><span className="feel-label">{t(s.label)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
