import type { ComponentProps } from "react";
import { usePress } from "./usePress";

/** A plain button that finishes its press before acting: the pickers' rows and tiles. */
export default function PressButton({ onClick, ...rest }: Omit<ComponentProps<"button">, "onClick" | "type"> & { onClick: () => void }) {
  return <button type="button" {...rest} {...usePress(onClick)} />;
}
