import { useQueryClient } from "@tanstack/react-query";
import { useDeleteVisitDrink, useInsertUserVisitDrink } from "@/api/visit_drinks";
import { useAuth } from "@/providers/AuthProvider";
import { haptic } from "./haptics";
import { t } from "./i18n";
import { toast } from "./toast";
import { friendlyError } from "./errors";
import { enqueue, isOfflineError } from "./pendingDrinks";

const REPEAT_MS = 60_000;

/** Take back a drink that was just logged. */
export function useUndoDrink() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const remove = useDeleteVisitDrink();
  // A promise, not mutate's callbacks: those are dropped once the screen that logged the drink is gone.
  return async (id: string) => {
    try {
      await remove.mutateAsync(id as any);
      queryClient.invalidateQueries({ queryKey: ["user_visits", userId] });
      toast(t("Drink removed"), "success");
    } catch {
      toast(t("Couldn't remove it."), "error");
    }
  };
}

/** Remove a drink from a past or current visit, with a message that can put it back as it was. Answers false when it's still there. */
export function useRemoveDrink() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const remove = useDeleteVisitDrink();
  const insert = useInsertUserVisitDrink();
  const putBack = async (visitId: string, d: any) => {
    try {
      await insert.mutateAsync({ drink: { user_visit_id: visitId, drink_id: d.drink_id, ml: d.ml, timestamp: d.timestamp, alcohol_percentage: d.alcohol_percentage } });
      queryClient.invalidateQueries({ queryKey: ["user_visits", userId] });
    } catch (e) {
      toast(friendlyError(e as Error, t("Couldn't put it back. Try again.")), "error");
    }
  };
  return async (visitId: string, d: any) => {
    if (remove.isPending) return false;
    try {
      await remove.mutateAsync(d.id);
      toast(d.name ?? t("Your drink"), "success", { label: t("Drink removed"), ms: 6000, action: { label: t("Undo"), run: () => putBack(visitId, d) } });
      return true;
    } catch (e) {
      toast(friendlyError(e as Error, t("Couldn't remove it.")), "error");
      return false;
    }
  };
}

/**
 * Log a drink into the current visit, then confirm it with a toast that can
 * undo it. If the same drink was already logged in the last minute (a double
 * tap, usually), the toast says so, so it's easy to take back.
 */
export function useLogDrink() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const insert = useInsertUserVisitDrink();
  const undo = useUndoDrink();

  const log = (
    visit: { id: string; location?: { id: any }; drinks?: any[] },
    drink: { id: any; name?: string },
    ml: number | string,
    opts: { label?: string; onLogged?: () => void } = {},
  ) => {
    const now = Date.now();
    const repeat = (visit.drinks ?? []).some(
      (d: any) => String(d.drink_id) === String(drink.id) && now - new Date(d.timestamp).getTime() < REPEAT_MS,
    );
    // No signal: keep it on the phone with its real time, and send it when the connection is back.
    const queue = () => {
      enqueue({ user_visit_id: visit.id, drink_id: Number(drink.id), ml: Number(ml), timestamp: new Date(now).toISOString(), name: drink.name, userId: userId ?? undefined });
      setTimeout(() => haptic("tick"), 120);
      toast(drink.name ?? t("Your drink"), "drink", { label: t("Saved on your phone: it'll be sent when you're back online"), ms: 5000 });
      opts.onLogged?.();
    };
    if (typeof navigator !== "undefined" && navigator.onLine === false) return queue();
    insert.mutate(
      { drink: { user_visit_id: visit.id, drink_id: drink.id, ml }, location_id: visit.location?.id },
      {
        onSuccess(res) {
          queryClient.invalidateQueries({ queryKey: ["user_visits", userId] });
          setTimeout(() => haptic(repeat ? "thud" : "tick"), 120);
          toast(drink.name ?? t("Your drink"), "drink", {
            label: repeat ? t("Again within a minute") : opts.label ?? t("Logged"),
            ms: repeat ? 7000 : 5000,
            action: res?.id
              ? {
                  label: t("Undo"),
                  run: () => undo(res.id),
                  undoDrink: res.id,
                }
              : undefined,
          });
          opts.onLogged?.();
        },
        onError(e: any) {
          if (isOfflineError(e)) return queue();
          haptic("thud");
          toast(friendlyError(e, t("Couldn't log it. Try again.")), "error");
        },
      },
    );
  };

  return { log, isPending: insert.isPending };
}
