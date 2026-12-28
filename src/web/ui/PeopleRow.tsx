import { router } from "../router";
import AvatarGroup from "./AvatarGroup";
import PressButton from "./PressButton";
import Icon from "./Icon";
import { t } from "./i18n";

/** "Add people": the faces picked so far and a round plus, both opening the people picker. For a visit or, `big`, a group: there they're what the page is about. */
export default function PeopleRow({ userIds, changeLabel, big }: { userIds: string[]; changeLabel: string; big?: boolean }) {
  const most = big ? 4 : 5; // on one line with the plus
  const pick = () => router.push("/search/people");
  return (
    <div className="vf-row vf-who" data-big={big || undefined}>
      <h2 id="vf-who-title">{t("Add people")}</h2>
      {userIds.length ? <button type="button" className="plain" onClick={pick} aria-label={changeLabel}><AvatarGroup userIds={userIds} size={big ? 56 : 36} max={userIds.length > most ? most - 1 : most} /></button> : null}
      <PressButton className="slot slot--round" onClick={pick} aria-labelledby="vf-who-title"><Icon name="plus" size={big ? 22 : 15} /></PressButton>
    </div>
  );
}
