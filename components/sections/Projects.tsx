"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProjectModal } from "@/components/sections/ProjectModal";
import { projects } from "@/data/projects";
import type { Project } from "@/types";
import { projectPlanets as planets, shortTitle } from "@/lib/planets";

const ProjectSystem = dynamic(() => import("@/components/three/ProjectSystem").then((m) => m.ProjectSystem), {
  ssr: false,
  loading: () => <div className="h-full w-full" aria-hidden="true" />,
});

/**
 * Projects as a small solar system: each project is a planet orbiting a
 * point-cloud head. Hover slows the orbits and names the planet; click or
 * tap opens that project. A hidden list of the same projects appears when
 * tabbed into, so keyboard and screen-reader users can open them too.
 */
export function Projects() {
  const [active, setActive] = useState<Project | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const open = (id: string) => setActive(projects.find((p) => p.id === id) ?? null);

  return (
    <section id="projects" className="theme-dark relative py-24 sm:py-28" aria-labelledby="projects-title">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading
          id="projects-title"
          title="Projects"
          description="Each planet is a project: agents, classifiers, anomaly detection and NLP. Open one to read the problem, run its pipeline and see the stack."
        />
      </div>

      <div className="relative mx-auto h-[440px] sm:h-[min(78svh,640px)] max-w-7xl">
        <ProjectSystem planets={planets} hovered={hovered} onHover={setHovered} onSelect={open} />

        <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm text-text-muted" aria-hidden="true">
          {hovered ? (
            <>
              <span className="text-text">{shortTitle[hovered] ?? hovered}</span>: click to open
            </>
          ) : (
            <>
              <span className="sm:hidden">Tap a planet to open a project</span>
              <span className="hidden sm:inline">Hover a planet to slow the orbits, click to open it</span>
            </>
          )}
        </p>

        {/* Keyboard and screen-reader way in: hidden until tabbed into */}
        <ul
          className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:top-4 focus-within:left-6 focus-within:flex focus-within:flex-col focus-within:gap-1"
          aria-label="Projects"
        >
          {planets.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => open(p.id)}
                onFocus={() => setHovered(p.id)}
                onBlur={() => setHovered(null)}
                aria-haspopup="dialog"
                className="inline-flex items-center gap-2 rounded-sm border border-line-strong bg-ink/80 px-2.5 py-1 text-sm text-text"
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />
                {projects.find((x) => x.id === p.id)?.title}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <ProjectModal project={active} onClose={() => setActive(null)} />
    </section>
  );
}
