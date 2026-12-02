"use client";

import { useEffect } from "react";

/**
 * Keeps <html data-theme> in sync with the section crossing the middle of
 * the viewport. The theme tokens are animatable, so changing the attribute
 * cross-fades the whole page between dark and light instead of cutting.
 */
export function ThemeScroller() {
  useEffect(() => {
    const root = document.documentElement;
    let last = 0;
    let trailing: ReturnType<typeof setTimeout> | undefined;

    const update = () => {
      const mid = window.innerHeight / 2;
      const sections = document.querySelectorAll<HTMLElement>("main [data-theme], footer[data-theme]");
      for (const el of sections) {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) {
          const theme = el.dataset.theme ?? "dark";
          if (root.dataset.theme !== theme) root.dataset.theme = theme;
          return;
        }
      }
    };

    // Throttled to ~10 checks a second, plus one trailing check after scrolling stops
    const onScroll = () => {
      const now = performance.now();
      if (now - last > 100) {
        last = now;
        update();
      }
      clearTimeout(trailing);
      trailing = setTimeout(update, 120);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      clearTimeout(trailing);
    };
  }, []);

  return null;
}
