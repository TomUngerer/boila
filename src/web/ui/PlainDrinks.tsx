import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDrinkList } from "@/api/drinks";
import { fmtSize, lastMl, PLAIN_ML } from "./drinkSizes";
import Icon from "./Icon";
import { t } from "./i18n";
import { PLAIN, type Plain } from "./plain";
import { usePress } from "./usePress";

type Choice = { id: number; name: string; ml: number; plain: Plain };

let asked = false;

/** A lager, some wine, a cocktail or a shot, when you don't know which: one tap, nothing to look up. `sizes`: a screen reader says how much a tap logs. `title`: say above them what they're for, where nothing else does. */
export default function PlainDrinks({ onPick, disabled, sizes, title }: { onPick: (d: Choice) => void; disabled?: boolean; sizes?: boolean; title?: boolean }) {
  const queryClient = useQueryClient();
  const { data, isPending } = useDrinkList();
  const list = (data as any[] | undefined) ?? [];
  const known = list.some((d) => d.plain);
  // A list saved on the phone before these existed: asked for again, once.
  useEffect(() => {
    if (!data || known || asked) return;
    asked = true;
    void queryClient.invalidateQueries({ queryKey: ["drinks"] });
  }, [data, known]);
  if (!isPending && !known) return null;
  return (
    <div className="plains" role="group" aria-label={t("Not sure what it is?")}>
      {title ? <p aria-hidden="true">{t("Not sure what it is?")}</p> : null}
      {PLAIN.map((p) => {
        const id = Number(list.find((d) => d.plain === p.key)?.id ?? 0);
        const ml = Number(lastMl(id, p.kind)) || PLAIN_ML[p.key];
        return <PlainButton key={p.key} icon={p.icon} label={t(p.label)} size={sizes ? fmtSize(ml) : undefined} disabled={disabled || !id} onClick={() => onPick({ id, name: t(p.label), ml, plain: p.key })} />;
      })}
    </div>
  );
}

function PlainButton({ icon, label, size, disabled, onClick }: { icon: string; label: string; size?: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className="plain-drink" aria-label={size ? `${label}, ${size}` : undefined} disabled={disabled} {...usePress(onClick)}>
      <span className="plain-glass"><Icon name={icon} size={20} /></span>
      <span>{label}</span>
    </button>
  );
}
