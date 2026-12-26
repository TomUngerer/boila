/** A searchable list that sets ["selected", key] and goes back. */
import { useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { normalizeString } from "@/helpers/normalizeString";
import useStrings from "@/constants/strings";
import { router } from "../router";
import { SearchInput } from "./Field";
import Icon from "./Icon";
import { Empty, SkeletonList } from "./State";

export default function SimplePicker<T extends { id: number | string; name: string }>({ selectKey, items, loading, empty, footer, label = "Search", current }: { selectKey: string; items: T[]; loading?: boolean; empty: string; footer?: ReactNode; label?: string; current?: number | string | null }) {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const qn = normalizeString(query);
    return qn ? items.filter((i) => normalizeString(i.name).includes(qn)) : items;
  }, [items, query]);
  const pick = (item: T) => { queryClient.setQueryData(["selected", selectKey], item); router.back(); };
  return (
    <div className="page stack">
      {items.length > 8 ? <SearchInput value={query} onChange={setQuery} label={label} autoFocus /> : null}
      {loading ? <SkeletonList rows={6} /> : shown.length ? (
        <ul className="list list--card">
          {shown.map((i) => (
            <li key={i.id}>
              <button type="button" className="item" onClick={() => pick(i)} aria-current={current === i.id ? "true" : undefined}>
                <span className="item-body"><span className="item-title">{i.name}</span></span>
                {current === i.id ? <Icon name="check" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : <Empty title={query ? getString("search.no_results") : empty} />}
      {footer}
    </div>
  );
}
