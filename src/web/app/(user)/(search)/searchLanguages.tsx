import { useQueryClient } from "@tanstack/react-query";
import { LANGUAGES } from "@/constants/Data";
import PressButton from "../../../ui/PressButton";
import { router } from "../../../router";

export default function SearchLanguages() {
  const queryClient = useQueryClient();
  return (
    <div className="page picker">
      <ul className="list list--cards">
        {LANGUAGES.map((l) => (
          <li key={l.value}><PressButton className="item" onClick={() => { queryClient.setQueryData(["selected", "language"], l.value); router.back(); }}><span aria-hidden="true">{l.flag}</span><span className="item-body"><span className="item-title">{l.label}</span></span></PressButton></li>
        ))}
      </ul>
    </div>
  );
}
