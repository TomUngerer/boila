import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDrinkList } from "@/api/drinks";
import { fmtSize, lastMl, PLAIN_ML } from "./drinkSizes";
import Icon from "./Icon";
import { t } from "./i18n";
import { PLAIN } from "./plain";
import { usePress } from "./usePress";

type Choice = { id: number; name: string; ml: number };

let asked = false;

/** A lager, some wine, a cocktail or a shot, when you don't know which: one tap, nothing to look up. `sizes`: say how much a tap logs. */
export default function PlainDrinks({ onPick, disabled, sizes }: { onPick: (d: Choice) => void; disabled?: boolean; sizes?: boolean }) {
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
      {PLAIN.map((p) => {
        const id = Number(list.find((d) => d.plain === p.key)?.id ?? 0);
        const ml = Number(lastMl(id, p.kind)) || PLAIN_ML[p.key];
        return <PlainButton key={p.key} icon={p.icon} label={t(p.label)} size={sizes ? fmtSize(ml) : undefined} disabled={disabled || !id} onClick={() => onPick({ id, name: t(p.label), ml })} />;
      })}
    </div>
  );
}

function PlainButton({ icon, label, size, disabled, onClick }: { icon: string; label: string; size?: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className="big plain-drink" data-tone="paper" disabled={disabled} {...usePress(onClick)}>
      <Icon name={icon} size={20} />
      <span>{label}</span>
      {size ? <small>{size}</small> : null}
    </button>
  );
}
