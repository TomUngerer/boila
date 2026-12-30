import { t } from "./i18n";
import { toast } from "./toast";

/** What to say once an edit is sent: it's live (`done`), it waits for an admin, or nothing was changed. */
export function editSent(result: "applied" | "waiting" | "partly" | "same", done: string) {
  if (result === "waiting") toast(t("Thanks, we'll check it"), "success");
  else if (result === "partly") toast(t("It's live. We'll check the name and address first."), "success");
  else toast(result === "applied" ? done : t("Nothing was changed"), result === "applied" ? "success" : "info");
}
