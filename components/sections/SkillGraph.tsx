"use client";

import { useEffect, useRef, useState } from "react";
import { skills } from "@/data/skills";
import type { Skill, SkillCategory } from "@/types";
import { usePrefersReducedMotion } from "@/hooks/usePointer";
import { useInViewOnce } from "@/hooks/useInViewOnce";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

/**
 * The stack as a neural network: skills sit in three layers and connect to
 * an output layer of the projects and roles where they were actually used
 * (derived from each skill's usages). Hover, focus or click any node to
 * trace its connections; signal pulses run along the active edges.
 */

const layers: { title: string; categories: SkillCategory[] }[] = [
  { title: "Foundations", categories: ["Programming Languages", "Developer Tools", "Cloud"] },
  { title: "Data & geospatial", categories: ["Databases", "Geospatial & Remote Sensing"] },
  { title: "Models & serving", categories: ["AI & Machine Learning", "Generative AI", "Frameworks"] },
];

const outputs = [
  { id: "o-agentic", label: "Agentic GeoAI Platform", match: ["Agentic"] },
  { id: "o-crop", label: "Crop detection models", match: ["Crop"] },
  { id: "o-rag", label: "Document RAG", match: ["RAG"] },
  { id: "o-solar", label: "Solar thermal-risk monitoring", match: ["Solar"] },
  { id: "o-ron", label: "RON, NLP companion", match: ["RON"] },
  { id: "o-edu", label: "EduVerse (Dhee Coding Lab)", match: ["EduVerse"] },
  { id: "o-genz", label: "NLP models (Genz Educate)", match: ["Genz"] },
  { id: "o-web", label: "Portfolio & side projects", match: ["portfolio", "Tracker"] },
];

interface Edge {
  skill: string;
  output: string;
}

function buildEdges(): Edge[] {
  const edges: Edge[] = [];
  const seen = new Set<string>();
  for (const s of skills) {
    for (const u of s.usages) {
      const targets = u.context === "All projects" ? outputs : outputs.filter((o) => o.match.some((m) => u.context.includes(m)));
      for (const o of targets) {
        const key = `${s.id}>${o.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push({ skill: s.id, output: o.id });
      }
    }
  }
  return edges;
}

const EDGES = buildEdges();

type Pt = { x: number; y: number };

export function SkillGraph() {
  const edges = EDGES;
  const reducedMotion = usePrefersReducedMotion();
  // Phones/tablets: two columns (all skills | projects) instead of four layers
  const compact = useMediaQuery("(max-width: 1023px)");
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const active = hovered ?? pinned;

  // ---- measure dot positions so edges connect real elements -----------------
  const containerRef = useRef<HTMLDivElement>(null);
  const dots = useRef(new Map<string, HTMLElement>());
  const [pts, setPts] = useState<Record<string, Pt>>({});
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const next: Record<string, Pt> = {};
      dots.current.forEach((d, id) => {
        const r = d.getBoundingClientRect();
        next[id] = { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      });
      setPts(next);
      setSize({ w: box.width, h: box.height });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  const register = (id: string) => (node: HTMLElement | null) => {
    if (node) dots.current.set(id, node);
    else dots.current.delete(id);
  };

  // ---- which nodes and edges are lit ----------------------------------------
  const isOutput = active?.startsWith("o-") ?? false;
  const activeEdges = new Set(
    edges.filter((e) => active && (e.skill === active || e.output === active)).map((e) => `${e.skill}>${e.output}`),
  );
  const litNodes = new Set<string>();
  if (active) {
    litNodes.add(active);
    edges.forEach((e) => {
      if (e.skill === active) litNodes.add(e.output);
      if (e.output === active) litNodes.add(e.skill);
    });
  }

  const svgRef = useRef<SVGSVGElement>(null);
  const seen = useInViewOnce(svgRef, 0.2);

  const path = (e: Edge) => {
    const a = pts[e.skill];
    const b = pts[e.output];
    if (!a || !b) return null;
    const dx = (b.x - a.x) * 0.5;
    return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
  };

  const activeSkill: Skill | undefined = !isOutput ? skills.find((s) => s.id === active) : undefined;
  const activeOutput = isOutput ? outputs.find((o) => o.id === active) : undefined;
  const feeding = activeOutput ? skills.filter((s) => edges.some((e) => e.output === activeOutput.id && e.skill === s.id)) : [];

  const nodeHandlers = (id: string) => ({
    onPointerEnter: () => setHovered(id),
    onPointerLeave: () => setHovered(null),
    onFocus: () => setHovered(id),
    onBlur: () => setHovered(null),
    onClick: () => setPinned((p) => (p === id ? null : id)),
    "aria-pressed": pinned === id,
  });

  return (
    <div>
      <div ref={containerRef} className="relative">
        {/* Edges sit behind the nodes; labels have a background so lines tuck under them */}
        <svg
          ref={svgRef}
          width={size.w}
          height={size.h}
          className="pointer-events-none absolute inset-0 text-text"
          data-visible={seen ? "" : undefined}
          aria-hidden="true"
        >
          {edges.map((e, i) => {
            const d = path(e);
            if (!d) return null;
            const key = `${e.skill}>${e.output}`;
            const on = activeEdges.has(key);
            return (
              <g key={key}>
                <path
                  d={d}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={on ? 1.6 : 0.9}
                  strokeOpacity={active ? (on ? 0.9 : 0.12) : 0.32}
                  className="graph-edge transition-[stroke-opacity,stroke-width] duration-300"
                  style={{ animationDelay: `${(i % 12) * 40}ms` }}
                />
                {!reducedMotion && (on || (!active && i % 3 === 0)) && (
                  <circle r={on ? 2.6 : 1.8} fill="currentColor" opacity={on ? 0.95 : 0.5}>
                    <animateMotion dur={on ? "1.3s" : "3.2s"} begin={`${(i % 7) * 0.18}s`} repeatCount="indefinite" path={d} />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>

        <div
          className={cn(
            "relative grid",
            compact ? "grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] gap-x-8" : "grid-cols-[1fr_1fr_1.15fr_1.15fr] gap-x-14",
          )}
        >
          <SkillColumns compact={compact}>
          {layers.map((layer) => (
            <div key={layer.title}>
              <p className="data mb-4 text-xs text-text-muted">{layer.title}</p>
              {layer.categories.map((cat) => {
                const items = skills.filter((s) => s.category === cat);
                if (!items.length) return null;
                return (
                  <div key={cat} className="mb-5">
                    <p className="mb-1.5 text-[13px] font-semibold text-text">{cat}</p>
                    <ul className="space-y-1">
                      {items.map((s) => {
                        const lit = litNodes.has(s.id);
                        return (
                          <li key={s.id}>
                            <button
                              type="button"
                              {...nodeHandlers(s.id)}
                              className={cn(
                                "group inline-flex max-w-full items-center gap-2 rounded-sm bg-ink py-0.5 pr-1 text-left transition-colors duration-200",
                                compact ? "text-[13px]" : "text-[14px]",
                                active && !lit ? "text-text-muted/60" : lit ? "text-text" : "text-text-muted hover:text-text",
                              )}
                            >
                              <span className="truncate">{s.name}</span>
                              <span
                                ref={register(s.id)}
                                className={cn(
                                  "h-2 w-2 shrink-0 rounded-full border transition-colors duration-200",
                                  lit ? "border-text bg-text" : "border-line-strong bg-ink",
                                )}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          ))}
          </SkillColumns>

          {/* Output layer */}
          <div className="flex flex-col">
            <p className="data mb-4 text-xs text-text-muted">Projects & roles</p>
            <ul className={cn("flex flex-1 flex-col", compact ? "justify-around py-2" : "justify-center space-y-3")}>
              {outputs.map((o) => {
                const lit = litNodes.has(o.id);
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      {...nodeHandlers(o.id)}
                      className={cn(
                        "inline-flex items-start gap-2.5 rounded-sm bg-ink py-1 pr-1 text-left font-semibold transition-colors duration-200",
                        compact ? "text-[12.5px] leading-snug" : "text-[14px]",
                        active && !lit ? "text-text-muted/60" : "text-text",
                      )}
                    >
                      <span
                        ref={register(o.id)}
                        className={cn(
                          "relative mt-0.5 h-3 w-3 shrink-0 rounded-full border-2 transition-colors duration-200",
                          lit ? "border-text bg-text" : "border-text bg-ink",
                        )}
                      >
                        {lit && !reducedMotion && <span className="absolute -inset-1.5 animate-ping rounded-full border border-text opacity-40" />}
                      </span>
                      {o.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      {/* What the current selection means */}
      <div
        className={cn(
          "border-t border-line",
          compact ? "sticky bottom-0 z-20 mt-4 max-h-[40vh] overflow-y-auto bg-ink/95 py-3 backdrop-blur-sm" : "mt-8 min-h-[7rem] pt-5",
        )}
        aria-live="polite"
      >
        {activeSkill ? (
          <div className="grid gap-x-10 gap-y-3 md:grid-cols-[14rem_minmax(0,1fr)]">
            <div>
              <p className="text-sm text-text-muted">{activeSkill.category}</p>
              <p className="display mt-1 text-xl font-semibold text-text">{activeSkill.name}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {activeSkill.usages.map((u) => (
                <li key={u.context} className="border-l-2 border-line-strong pl-3">
                  <p className="text-[15px] font-semibold text-text">{u.context}</p>
                  <p className="mt-0.5 text-sm text-text-muted">{u.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : activeOutput ? (
          <div className="grid gap-x-10 gap-y-3 md:grid-cols-[14rem_minmax(0,1fr)]">
            <div>
              <p className="text-sm text-text-muted">Built with {feeding.length} skills</p>
              <p className="display mt-1 text-xl font-semibold text-text">{activeOutput.label}</p>
            </div>
            <p className="text-[15px] leading-7 text-text-muted">{feeding.map((s) => s.name).join(", ")}</p>
          </div>
        ) : (
          <p className="text-[15px] text-text-muted">Choose a skill or a project to trace its connections.</p>
        )}
      </div>
    </div>
  );
}

/** Desktop: the three skill layers are separate grid columns. Compact: one column. */
function SkillColumns({ compact, children }: { compact: boolean; children: React.ReactNode }) {
  return compact ? <div>{children}</div> : <>{children}</>;
}
