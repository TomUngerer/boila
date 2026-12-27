import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDeleteUserVisit } from "@/api/visits";
import { router } from "../router";
import { friendlyError } from "./errors";
import { t } from "./i18n";
import { toast } from "./toast";

/** Leaves for Today, undoing the check-in made on the way here. One that was already going stays: only this step is dropped. */
function Cancel() {
  const queryClient = useQueryClient();
  const remove = useDeleteUserVisit();
  const cancel = async () => {
    const started = queryClient.getQueryData<string[]>(["selected", "started"]) ?? [];
    try {
      for (const id of started) {
        await remove.mutateAsync(id);
        queryClient.setQueryData<string[]>(["selected", "started"], (ids) => (ids ?? []).filter((x) => x !== id));
      }
    } catch (e) {
      return toast(friendlyError(e as Error, t("Couldn't cancel your check-in. Try again.")), "error");
    }
    router.home();
    if (started.length) toast(t("Check-in cancelled"));
  };
  return <button type="button" className="step-cancel" onClick={cancel} disabled={remove.isPending}>{t("cancel")}</button>;
}

/**
 * One step of a check-in: a question, the three steps, then the buttons. The last ones stay in reach of the thumb.
 * `list`: the step shows its list, over the whole width. Searching it hides the question and the circles, to leave
 * the results room above the keyboard; they stay hidden until something's picked, so no row moves under a tap.
 */
export default function Step({ title, steps, children, foot, cancel, list }: { title: string; steps: ReactNode; children?: ReactNode; foot?: ReactNode; cancel?: boolean; list?: boolean }) {
  const [searching, setSearching] = useState(false);
  useEffect(() => { setSearching(false); scrollTo(0, 0); }, [list]);
  useEffect(() => { if (searching) scrollTo(0, 0); }, [searching]);
  return (
    <div className={`page flow step${list ? " step--list picker" : ""}`} data-searching={searching || undefined}
      onFocus={(e) => { if (list && (e.target as HTMLElement).matches("input[type=search]")) setSearching(true); }}>
      <h1 className="step-title">{title}</h1>
      {steps}
      <div className="step-body">{children}</div>
      {foot || cancel ? (
        <div className="flow-foot step-foot">
          {foot}
          {cancel ? <Cancel /> : null}
        </div>
      ) : null}
    </div>
  );
}
