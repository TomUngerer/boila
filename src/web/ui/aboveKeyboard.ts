import { useEffect, useRef } from "react";

/**
 * On phones the search box sits at the bottom, above the tab bar when there is one. While the keyboard is open the tab bar goes
 * (html[data-keyboard]) and the box sits on the keyboard. Android shrinks the page for its keyboard; an iPhone covers
 * the page instead, so there the box is moved up by what is covered. A keyboard is more than 200px: Chrome on
 * Android's own two bars take 136px as they slide, and nothing must move for those.
 */
export function useAboveKeyboard() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    if (!vv) return;
    let up = false;
    let width = 0;
    let tallest = 0;
    const update = () => {
      const box = ref.current;
      if (!box) return;
      tallest = innerWidth === width ? Math.max(tallest, innerHeight) : innerHeight;
      width = innerWidth;
      const covered = vv.scale > 1.01 ? 0 : Math.round(innerHeight - vv.height - vv.offsetTop);
      // Opens while typing; then stays until the keyboard has gone, so nothing flashes on the way down.
      up = (covered > 200 || tallest - innerHeight > 200) && (up || box.contains(document.activeElement)) && matchMedia("(max-width: 699px)").matches;
      box.style.bottom = up && covered > 200 ? `${covered}px` : "";
      root.toggleAttribute("data-keyboard", up);
    };
    update();
    addEventListener("resize", update);
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      removeEventListener("resize", update);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      root.removeAttribute("data-keyboard");
    };
  }, []);
  return ref;
}
