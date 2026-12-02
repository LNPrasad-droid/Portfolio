"use client";

import dynamic from "next/dynamic";
import { FileDown } from "lucide-react";
import { profile } from "@/data/profile";

const NeuralHead = dynamic(() => import("@/components/three/NeuralHead").then((m) => m.NeuralHead), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden="true" />,
});

/** Things I actually work with */
const focus = ["Agentic AI", "RAG systems", "Classical ML", "Time-series models", "NLP"];

const delay = (i: number) => ({ animationDelay: `${0.9 + i * 0.08}s` });

/**
 * Centre-stage hero: the point-cloud head (built from my photo when one is
 * set) fills the middle, the satellite orbits it, and the name sits across
 * the lower part of the head. The name uses difference blending so it stays
 * legible over both the black stage and the bright points.
 */
export function Hero() {
  return (
    <section data-theme="dark" id="home" className="relative flex min-h-[100svh] flex-col overflow-hidden">
      {/* The head: full-bleed canvas, centred */}
      <div className="absolute inset-x-0 top-12 bottom-[30%] sm:bottom-[26%]">
        <NeuralHead portrait={profile.portrait || undefined} />
      </div>

      <div className="pointer-events-none relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pt-24">
        <div className="flex items-start justify-between text-sm text-text-muted">
          <p className="data rise" style={delay(0)}>
            {profile.location}
          </p>
          <p className="rise hidden text-right sm:block" style={delay(1)}>
            {profile.availability}
          </p>
        </div>

        <div className="mt-auto pb-8 text-center sm:pb-10">
          <h1
            className="display rise mx-auto text-[clamp(2.4rem,6.4vw,6.4rem)] leading-[0.95] font-semibold text-white mix-blend-difference"
            style={delay(2)}
          >
            {profile.fullName}
          </h1>
          <p className="rise mx-auto mt-5 max-w-2xl text-base text-text sm:text-lg" style={delay(3)}>
            {profile.headline}
          </p>

          <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Focus areas">
            {focus.map((f, i) => (
              <li
                key={f}
                className="rounded-sm border border-line-strong bg-ink/60 px-2.5 py-1 text-sm text-text-muted backdrop-blur-sm"
                style={{ animation: `chip-in 0.45s cubic-bezier(0.23,1,0.32,1) ${1.25 + i * 0.06}s both` }}
              >
                {f}
              </li>
            ))}
          </ul>

          <div className="rise pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-3" style={delay(5)}>
            <a
              href="#projects"
              className="press rounded-sm bg-signal px-5 py-3 text-sm font-semibold text-signal-ink transition-[filter] hover:brightness-110"
            >
              See projects
            </a>
            <a
              href={profile.resumeUrl}
              download
              className="press inline-flex items-center gap-2 rounded-sm border border-line-strong bg-ink/60 px-5 py-3 text-sm font-semibold text-text backdrop-blur-sm transition-colors hover:border-signal"
            >
              <FileDown size={16} aria-hidden="true" />
              Download resume
            </a>
          </div>
          <p className="rise mt-6 text-xs text-text-muted sm:hidden" style={delay(6)}>
            {profile.availability}
          </p>
        </div>
      </div>

      <p className="rise pointer-events-none absolute right-6 bottom-4 z-10 hidden max-w-xs text-right text-xs text-text-muted lg:block" style={delay(6)}>
        {profile.portrait ? "My photo, animated." : "Neural point cloud."} It follows your cursor; the satellite
        scans it on every pass.
      </p>
    </section>
  );
}
