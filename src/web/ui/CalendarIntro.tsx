import Face from "./Face";
import Icon from "./Icon";
import { t } from "./i18n";

/** How the calendar works, in place of "Nothing logged" until there's a first visit. */
export default function CalendarIntro() {
  return (
    <section className="cal-intro">
      <h3>{t("Your nights out, day by day")}</h3>
      <ul>
        <li><span aria-hidden="true"><Icon name="location-dot" size={18} /></span>{t("Every check-in and drink lands here by itself. Days with one get a dot.")}</li>
        <li><span aria-hidden="true"><Icon name="calendar" regular size={18} /></span>{t("Swipe to change day, or tap one at the top.")}</li>
        <li><span aria-hidden="true"><Icon name="plus" size={18} /></span>{t("Forgot to check in? Go to that day and add the visit.")}</li>
        <li><span aria-hidden="true"><Face id={1} size={24} /></span>{t("The day after, say how you felt: your life bar learns from it.")}</li>
      </ul>
    </section>
  );
}
