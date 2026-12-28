import { useSyncExternalStore } from "react";

/** A computer: a wide window and a mouse or trackpad (so not a tablet, nor a phone on its side). */
const QUERY = "(min-width: 700px) and (hover: hover) and (pointer: fine)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export const useComputer = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);
