import { useEditors, useSetEditor } from "@/api/edits";
import { useIsAdmin } from "@/api/me";
import { EDITOR_POINTS } from "../../../../../../convex/lib/caps";
import { router } from "../../../../router";
import BoilaCap from "../../../../ui/BoilaCap";
import Button from "../../../../ui/Button";
import { UserRow } from "../../../../ui/rows";
import { Empty, ErrorNotice, Section, SkeletonList } from "../../../../ui/State";
import { friendlyError } from "../../../../ui/errors";
import { nf, t } from "../../../../ui/i18n";
import { toast } from "../../../../ui/toast";

/** Admins: who has enough points for the Boilà cap, to give it or not, and who has it. Anyone else gets it from their profile. */
export default function Editors() {
  const { data: isAdmin, isPending: asking } = useIsAdmin();
  const { data = [], isPending, error, refetch } = useEditors(!!isAdmin);
  const set = useSetEditor();
  if (!asking && !isAdmin) return <div className="page"><Empty title={t("Only admins can see this.")} /></div>;
  if (error) return <div className="page"><ErrorNotice error={error} retry={refetch} /></div>;
  if (asking || isPending) return <div className="page"><SkeletonList /></div>;
  if (!data.length) return <div className="page"><Empty icon={<BoilaCap size={64} />} title={t("Nobody has it yet")}>{t("People with %{p} points show up here, for you to decide. You can also give it from someone's profile, under their bottle caps.", { p: EDITOR_POINTS })}</Empty></div>;
  const give = async (u: { user_id: string; username: string }, editor: boolean, done: string) => {
    try {
      await set.mutateAsync({ user: u.user_id, editor });
      toast(done);
    } catch (e) {
      toast(friendlyError(e, t("Couldn't save. Try again.")), "error");
    }
  };
  const row = (u: (typeof data)[number]) => (
    <li key={u.user_id}>
      <UserRow user={{ ...u, f_name: t("%{p} points", { p: nf(u.points) }), l_name: "" }} press="main" onClick={() => router.push(`/@${u.username}`)} end={
        u.asked ? (
          <span className="editor-acts">
            <Button variant="light" size="small" disabled={set.isPending} onClick={() => give(u, false, t("Not given. They haven't been told."))}>{t("No")}</Button>
            <Button size="small" disabled={set.isPending} onClick={() => give(u, true, t("@%{name} has the Boilà cap", { name: u.username }))}>{t("Give it")}</Button>
          </span>
        ) : <Button variant="light" size="small" disabled={set.isPending} onClick={() => give(u, false, t("Taken back. They haven't been told."))}>{t("Take back")}</Button>
      } />
    </li>
  );
  const asked = data.filter((u) => u.asked), have = data.filter((u) => !u.asked);
  return (
    <div className="page slab people">
      <p className="muted">{t("With it, their corrections go live straight away. A place's name and address still wait for you.")}</p>
      {asked.length ? <Section title={t("To decide")}><ul className="list list--stack">{asked.map(row)}</ul></Section> : null}
      {have.length ? <Section title={t("They have it")}><ul className="list list--stack">{have.map(row)}</ul></Section> : null}
    </div>
  );
}
