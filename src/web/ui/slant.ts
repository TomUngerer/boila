/** The slanted top of Me, a profile and a bar's page, levelling and tipping over as the page scrolls. */
import { useLayoutEffect, useRef } from "react";

/** How far Me scrolls while its top straightens: the icons' way up to the corners (.me-corners in app.css). */
const ME_TRAVEL = 133.4;

/** Turns the slanted top as the page scrolls: --p goes from 0 to 1, --q on to 2.5 (app.css). `corners`: Me's two buttons. */
export function useSlant() {
  const head = useRef<HTMLElement>(null);
  const corners = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    // The tallest the window gets at this width: a phone browser's bars come and go while scrolling, and must not
    // change how far there is to go.
    let width = 0;
    let tallest = 0;
    const update = () => {
      if (!head.current) return;
      tallest = innerWidth === width ? Math.max(tallest, innerHeight) : innerHeight;
      width = innerWidth;
      // A page a little too short to scroll that far finishes at its end instead.
      const room = document.documentElement.scrollHeight - tallest;
      const travel = room > 60 ? Math.min(ME_TRAVEL, room) : ME_TRAVEL;
      const far = Math.max(-head.current.getBoundingClientRect().top / travel, 0);
      // --p stops with the buttons in their corners; --q goes on, so the slant turns until it's out of sight.
      const set = (el: HTMLElement | null, name: string, max: number) => {
        const to = String(Math.min(far, max));
        if (el && el.style.getPropertyValue(name) !== to) el.style.setProperty(name, to);
      };
      set(head.current, "--p", 1);
      set(corners.current, "--p", 1);
      set(head.current, "--q", 2.5);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return { head, corners };
}
