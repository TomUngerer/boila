import { useEffect, useState } from "react";

/** Once a phone has said how it's held, it still can when Today opens again. */
let heard = false;

/** Whether this phone really says how it's held. Not before it has: some have no sensor, some browsers block it or ask first. */
export function useTilt() {
  const [tilts, setTilts] = useState(heard);
  useEffect(() => {
    if (heard) return;
    const listen = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (a?.x == null || a.y == null) return;
      heard = true;
      setTilts(true);
      removeEventListener("devicemotion", listen);
    };
    addEventListener("devicemotion", listen);
    return () => removeEventListener("devicemotion", listen);
  }, []);
  return tilts;
}
