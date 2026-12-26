/** The past-visit form's state: what the picker screens selected, plus date and privacy. */
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSelectedLocationQuery, useSelectedUsersQuery, useSelectedVisitDrinksQuery } from "@/api/selected";

export type VisitDraft = { location: any; date: Date; attendeeIds: string[]; drinks: any[]; isPrivate: boolean };

export function useVisitDraft(initialDate: Date) {
  const { data: location } = useSelectedLocationQuery();
  const { data: users } = useSelectedUsersQuery();
  const { data: drinks } = useSelectedVisitDrinksQuery();
  const [date, setDate] = useState(initialDate);
  useEffect(() => setDate(initialDate), [initialDate.getTime()]);
  const [isPrivate, setIsPrivate] = useState(false);
  const ids = ((users as any[]) ?? []).map((u: any) => (typeof u === "string" ? u : u?.user_id ?? u?.id)).filter(Boolean);
  return { location: location ?? null, attendeeIds: ids, drinks: ((drinks as any[]) ?? []).filter((d: any) => d?.drink), date, setDate, isPrivate, setIsPrivate };
}

export function resetSelection(queryClient: ReturnType<typeof useQueryClient>) {
  for (const k of ["location", "date", "drink"]) queryClient.setQueryData(["selected", k], null);
  queryClient.setQueryData(["selected", "users"], []);
  queryClient.setQueryData(["selected", "visit_drinks"], []);
}
