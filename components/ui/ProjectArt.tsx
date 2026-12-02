"use client";

import { useRef } from "react";
import { useInViewOnce } from "@/hooks/useInViewOnce";
import type { Band } from "@/types";
import { band as bands } from "@/lib/bands";
import { cn } from "@/lib/utils";

/**
 * Neural point-cloud illustration for each project, drawn as SVG.
 * Deterministic (seeded), theme-aware (uses currentColor for the cloud and
 * the project's band colour for the highlighted structure), no image files.
 */

type Kind = "agentic" | "crop" | "rag" | "solar" | "nlp";

const W = 320;
const H = 220;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Dot {
  x: number;
  y: number;
  r: number;
  o: number;
  hot?: boolean;
}
interface Art {
  dots: Dot[];
  lines: [number, number, number, number, boolean?][];
}

function agentic(): Art {
  const r = rng(11);
  const hubs = [
    { x: 160, y: 110, n: "planner" },
    { x: 70, y: 60 },
    { x: 250, y: 58 },
    { x: 62, y: 166 },
    { x: 258, y: 164 },
    { x: 160, y: 196 },
  ];
  const dots: Dot[] = [];
  const lines: Art["lines"] = [];
  hubs.forEach((h, i) => {
    const count = i === 0 ? 120 : 70;
    for (let k = 0; k < count; k++) {
      const a = r() * Math.PI * 2;
      const d = Math.pow(r(), 0.7) * (i === 0 ? 26 : 18);
      dots.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, r: 0.9 + r() * 0.9, o: 0.35 + r() * 0.5, hot: i === 0 && d < 8 });
    }
    if (i > 0) lines.push([hubs[0].x, hubs[0].y, h.x, h.y, true]);
  });
  // data packets along edges
  hubs.slice(1).forEach((h) => {
    for (let k = 1; k < 6; k++) {
      const t = k / 6;
      dots.push({ x: hubs[0].x + (h.x - hubs[0].x) * t, y: hubs[0].y + (h.y - hubs[0].y) * t, r: 1.3, o: 0.9, hot: k % 2 === 0 });
    }
  });
  // background noise
  for (let k = 0; k < 220; k++) dots.push({ x: r() * W, y: r() * H, r: 0.6, o: 0.15 + r() * 0.2 });
  return { dots, lines };
}

function crop(): Art {
  const r = rng(23);
  const dots: Dot[] = [];
  const lines: Art["lines"] = [];
  // perspective field parcels: rows get denser toward the horizon
  const rows = 22;
  for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1);
    const y = 40 + Math.pow(t, 1.4) * 170;
    const spread = 0.45 + t * 0.55;
    const cols = 34;
    for (let i = 0; i < cols; i++) {
      const xN = (i / (cols - 1) - 0.5) * spread;
      const x = W / 2 + xN * W * 1.05 + (r() - 0.5) * 3;
      const parcel = Math.floor((xN + 0.5) * 6) + Math.floor(t * 4) * 7;
      const vigor = (Math.sin(parcel * 1.7) + 1) / 2; // per-parcel "NDVI"
      const inField = xN > -0.05 && xN < 0.2 && t > 0.35 && t < 0.75;
      dots.push({ x, y: y + (r() - 0.5) * 2, r: 0.7 + t * 1.3, o: 0.2 + vigor * 0.6, hot: inField });
    }
  }
  // detected field outline
  const pt = (xN: number, t: number): [number, number] => {
    const y = 40 + Math.pow(t, 1.4) * 170;
    const spread = 0.45 + t * 0.55;
    return [W / 2 + xN * spread * W * 1.05, y];
  };
  const c = [pt(-0.05, 0.35), pt(0.2, 0.35), pt(0.2, 0.75), pt(-0.05, 0.75)];
  c.forEach((p, i) => {
    const q = c[(i + 1) % 4];
    lines.push([p[0], p[1], q[0], q[1], true]);
  });
  return { dots, lines };
}

function rag(): Art {
  const r = rng(37);
  const dots: Dot[] = [];
  const lines: Art["lines"] = [];
  // three documents as dotted text lines on the left
  for (let d = 0; d < 3; d++) {
    const ox = 22 + d * 10;
    const oy = 40 + d * 12;
    for (let l = 0; l < 10; l++) {
      const len = 40 + r() * 24;
      for (let k = 0; k < len; k += 3) dots.push({ x: ox + k, y: oy + l * 11, r: 0.8, o: 0.3 + d * 0.15 });
    }
  }
  // embedding space on the right: clusters
  const centers = [
    [215, 70],
    [270, 120],
    [205, 160],
    [250, 185],
  ];
  const space: Dot[] = [];
  centers.forEach(([cx, cy]) => {
    for (let k = 0; k < 70; k++) {
      const a = r() * Math.PI * 2;
      const d = Math.pow(r(), 0.8) * 22;
      space.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: 1 + r() * 0.8, o: 0.3 + r() * 0.5 });
    }
  });
  dots.push(...space);
  // query point and its 4 nearest neighbours
  const q = { x: 236, y: 112 };
  dots.push({ x: q.x, y: q.y, r: 3.2, o: 1, hot: true });
  const nearest = [...space].sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y)).slice(0, 4);
  nearest.forEach((n) => {
    n.hot = true;
    n.r = 2;
    n.o = 1;
    lines.push([q.x, q.y, n.x, n.y, true]);
  });
  // flow from documents into the space
  lines.push([100, 95, 180, 110]);
  return { dots, lines };
}

function solar(): Art {
  const r = rng(53);
  const dots: Dot[] = [];
  const lines: Art["lines"] = [];
  // rows of panel tables in perspective
  const rows = 12;
  const hotTables = new Set(["3-5", "4-5", "7-2", "8-9"]);
  for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1);
    const y = 45 + t * 160;
    const scale = 0.55 + t * 0.45;
    for (let tb = 0; tb < 12; tb++) {
      const x0 = W / 2 + (tb - 6) * 22 * scale;
      const hot = hotTables.has(`${j}-${tb}`);
      for (let k = 0; k < 6; k++) {
        for (let m = 0; m < 2; m++) {
          dots.push({ x: x0 + k * 3 * scale, y: y + m * 3 * scale, r: 0.7 + t * 0.6, o: hot ? 1 : 0.25 + r() * 0.35, hot });
        }
      }
    }
  }
  // heat rings around hotspots
  [
    [W / 2 + (5 - 6) * 22 * 0.7 + 8, 45 + (3.5 / 11) * 160],
    [W / 2 + (2 - 6) * 22 * 0.84 + 8, 45 + (7 / 11) * 160],
    [W / 2 + (9 - 6) * 22 * 0.88 + 8, 45 + (8 / 11) * 160],
  ].forEach(([cx, cy]) => {
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      dots.push({ x: cx + Math.cos(a) * 14, y: cy + Math.sin(a) * 9, r: 0.8, o: 0.8, hot: true });
    }
  });
  return { dots, lines };
}

function nlp(): Art {
  const r = rng(71);
  const dots: Dot[] = [];
  const lines: Art["lines"] = [];
  // a conversation as a waveform of points; emotion intensity changes amplitude
  for (let i = 0; i < 260; i++) {
    const x = 20 + (i / 259) * (W - 40);
    const env = 0.35 + 0.65 * Math.abs(Math.sin(i / 30));
    const hot = i > 150 && i < 200;
    for (let k = 0; k < 4; k++) {
      const y = H / 2 + Math.sin(i / 6 + k) * 38 * env * (0.4 + r() * 0.6);
      dots.push({ x, y, r: 0.8 + r() * 0.7, o: 0.25 + r() * 0.5, hot: hot && k < 2 });
    }
  }
  // sentiment rails
  lines.push([20, H / 2 - 62, W - 20, H / 2 - 62]);
  lines.push([20, H / 2 + 62, W - 20, H / 2 + 62]);
  return { dots, lines };
}

const builders: Record<Kind, () => Art> = { agentic, crop, rag, solar, nlp };
const cache = new Map<Kind, Art>();

export const projectArtKind: Record<string, Kind> = {
  "agentic-geoai": "agentic",
  "crop-detection": "crop",
  "langgraph-rag": "rag",
  "solar-thermal-risk": "solar",
  ron: "nlp",
};

export function ProjectArt({ id, band, className, animate = true }: { id: string; band: Band; className?: string; animate?: boolean }) {
  const kind = projectArtKind[id] ?? "agentic";
  if (!cache.has(kind)) cache.set(kind, builders[kind]());
  const art = cache.get(kind)!;
  const groups = 4;
  const ref = useRef<SVGSVGElement>(null);
  // Animations wait until the image scrolls into view
  const seen = useInViewOnce(ref, 0.3);

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className={cn("art-cloud block h-auto w-full", className)}
      data-visible={seen || !animate ? "" : undefined}
      aria-hidden="true"
    >
      <g className={bands[band].text} stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.7}>
        {art.lines.map(([x1, y1, x2, y2, hot], i) => (
          <line
            key={`l${i}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeDasharray={hot ? undefined : "2 3"}
            className={animate && hot ? "art-line" : undefined}
            style={animate && hot ? { animationDelay: `${0.35 + i * 0.06}s` } : undefined}
            pathLength={hot ? 1 : undefined}
          />
        ))}
      </g>
      {Array.from({ length: groups }, (_, g) => (
        <g key={g} className={animate ? "art-dots" : undefined} style={animate ? { animationDelay: `${g * 0.08}s` } : undefined}>
          {art.dots
            .filter((_, i) => i % groups === g)
            .map((d, i) => (
              <circle
                key={i}
                cx={d.x.toFixed(1)}
                cy={d.y.toFixed(1)}
                r={d.r}
                fill="currentColor"
                fillOpacity={d.o}
                className={d.hot ? bands[band].text : "text-text"}
              />
            ))}
        </g>
      ))}
    </svg>
  );
}
