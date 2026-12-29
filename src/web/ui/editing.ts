import { useEffect } from "react";
import { useMe } from "@/api/me";
import { router } from "../router";

/**
 * Can they add and correct places and drinks? Everyone can, unless an admin stopped it: then nothing offers it, and
 * nothing says so. Not until we know: a button that shows and then goes would give it away.
 */
export function useCanEdit() {
  const { data: me } = useMe();
  return !!me && me.canEdit !== false;
}

/** On the forms themselves, for an old link: back to Explore. */
export function useEditorsOnly() {
  const stopped = useMe().data?.canEdit === false;
  useEffect(() => { if (stopped) router.replace("/explore"); }, [stopped]);
}
