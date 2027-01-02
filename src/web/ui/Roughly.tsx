import type { ReactNode } from "react";
import { t } from "./i18n";

/** Units with a guess in them (a plain drink): a small "~" hung beside the number, which stays centred on its word. */
export default function Roughly({ on, children }: { on?: boolean; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return <span className="roughly"><span className="roughly-sign" aria-hidden="true">~</span><span className="sr-only">{t("about")} </span>{children}</span>;
}
