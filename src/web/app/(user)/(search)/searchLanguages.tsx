import { useQueryClient } from "@tanstack/react-query";
import { LANGUAGES } from "@/constants/Data";
import { router } from "../../../router";

export default function SearchLanguages() {
  const queryClient = useQueryClient();
  return (
    <div className="page">
      <ul className="list list--card">
        {LANGUAGES.map((l) => (
          <li key={l.value}><button type="button" className="item" onClick={() => { queryClient.setQueryData(["selected", "language"], l.value); router.back(); }}><span aria-hidden="true">{l.flag}</span><span className="item-body"><span className="item-title">{l.label}</span></span></button></li>
        ))}
      </ul>
    </div>
  );
}
