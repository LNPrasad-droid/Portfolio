"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Staggers its `.reveal-item` children in when the container first scrolls
 * into view. Content that is already on screen at load, reduced-motion
 * visitors and no-JS visitors simply see everything (nothing is hidden by
 * default; JS only marks off-screen lists as pending).
 */
export function Reveal({
  as: Tag = "div",
  className,
  children,
}: {
  as?: "div" | "ul" | "ol";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement & HTMLUListElement & HTMLOListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;

    el.querySelectorAll<HTMLElement>(".reveal-item").forEach((item, i) => {
      item.style.animationDelay = `${Math.min(i, 8) * 60}ms`;
    });
    el.dataset.reveal = "pending";
    const play = () => {
      el.dataset.reveal = "play";
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && play(), { threshold: 0.15 });
    // Fallback: if observers are throttled (background tab), check on scroll so content never stays hidden
    const onScroll = () => {
      const b = el.getBoundingClientRect();
      if (b.top < window.innerHeight * 0.9 && b.bottom > 0) play();
    };
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
