/**
 * A tall, soft gradient band between a dark and a light section, so the
 * page moves between them gradually as you scroll. Static (nothing
 * animates, nothing repaints), with smoothstep-eased stops so the gradient
 * shows no visible banding.
 */

const COLORS = { dark: "#0a0a0a", light: "#e4e1da" } as const;
type Theme = keyof typeof COLORS;

const STEPS = 16;

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function easedGradient(from: string, to: string) {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const stops: string[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const e = t * t * (3 - 2 * t); // smoothstep: gentle at both ends
    const c = a.map((v, k) => Math.round(v + (b[k] - v) * e));
    stops.push(`rgb(${c[0]} ${c[1]} ${c[2]}) ${(t * 100).toFixed(2)}%`);
  }
  return `linear-gradient(to bottom, ${stops.join(", ")})`;
}

export function SectionBlend({ from, to }: { from: Theme; to: Theme }) {
  if (from === to) return null;
  return (
    <div
      aria-hidden="true"
      className="h-[clamp(140px,24vh,280px)]"
      style={{ backgroundImage: easedGradient(COLORS[from], COLORS[to]) }}
    />
  );
}
