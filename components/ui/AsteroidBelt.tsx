/**
 * A faint belt of grey rocks drifting slowly behind a section. Pure CSS
 * (transform-only animations, no canvas), decorative and hidden from
 * assistive tech. Positions are fixed so server and client markup match.
 */

// Irregular rock outlines in a 0..100 box; reused at different sizes and turns
const SHAPES = [
  // lumpy, elongated outlines (potato-shaped, like real small asteroids)
  "M8 52 L14 34 L30 26 L42 30 L58 20 L78 24 L92 40 L94 56 L84 70 L66 76 L54 72 L36 80 L18 74 Z",
  "M10 46 L22 30 L40 28 L50 18 L70 22 L86 34 L92 50 L80 62 L82 72 L62 80 L40 76 L24 70 L14 60 Z",
  "M6 50 L16 38 L28 36 L36 26 L56 28 L66 22 L84 30 L94 48 L88 62 L70 70 L60 78 L40 74 L22 68 Z",
  "M12 56 L10 40 L24 30 L44 32 L54 24 L74 28 L90 42 L88 58 L76 66 L58 74 L38 72 L22 70 Z",
];

// x / y in % of the section, size in px, drift distance (px), timings (s)
const ROCKS = [
  { x: 4, y: 18, s: 32, shape: 0, dx: 60, dy: 14, drift: 46, spin: 70, o: 0.21 },
  { x: 14, y: 64, s: 16, shape: 1, dx: -40, dy: -10, drift: 38, spin: 52, o: 0.18 },
  { x: 23, y: 36, s: 11, shape: 2, dx: 30, dy: 12, drift: 34, spin: 44, o: 0.17 },
  { x: 33, y: 82, s: 25, shape: 3, dx: 50, dy: -16, drift: 52, spin: 80, o: 0.17 },
  { x: 46, y: 12, s: 14, shape: 1, dx: -36, dy: 10, drift: 40, spin: 60, o: 0.16 },
  { x: 52, y: 54, s: 9, shape: 0, dx: 26, dy: -8, drift: 30, spin: 40, o: 0.15 },
  { x: 61, y: 90, s: 18, shape: 2, dx: -48, dy: -12, drift: 44, spin: 66, o: 0.17 },
  { x: 70, y: 28, s: 40, shape: 3, dx: -54, dy: 16, drift: 58, spin: 90, o: 0.18 },
  { x: 79, y: 70, s: 13, shape: 0, dx: 34, dy: 10, drift: 36, spin: 48, o: 0.17 },
  { x: 87, y: 44, s: 22, shape: 1, dx: -42, dy: -14, drift: 48, spin: 74, o: 0.19 },
  { x: 94, y: 8, s: 11, shape: 2, dx: -28, dy: 12, drift: 32, spin: 42, o: 0.16 },
  { x: 96, y: 80, s: 29, shape: 0, dx: -60, dy: -10, drift: 54, spin: 84, o: 0.19 },
];

export function AsteroidBelt() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden text-text-muted" aria-hidden="true">
      <svg width="0" height="0" className="absolute">
        <defs>
          <clipPath id="asteroid-shade" clipPathUnits="objectBoundingBox">
            <polygon points="0,0.62 1,0.38 1,1 0,1" />
          </clipPath>
        </defs>
      </svg>
      {ROCKS.map((r, i) => (
        <span
          key={i}
          className="asteroid absolute block"
          style={
            {
              left: `${r.x}%`,
              top: `${r.y}%`,
              width: r.s,
              height: r.s,
              opacity: r.o,
              "--dx": `${r.dx}px`,
              "--dy": `${r.dy}px`,
              animationDuration: `${r.drift}s`,
              animationDelay: `${-i * 3.7}s`,
            } as React.CSSProperties
          }
        >
          <svg
            viewBox="0 0 100 100"
            overflow="visible"
            className="asteroid-spin block h-full w-full"
            style={{ animationDuration: `${r.spin}s`, animationDirection: i % 2 ? "reverse" : "normal" }}
          >
            <path d={SHAPES[r.shape]} fill="currentColor" />
            {/* shaded underside so it reads as a lit rock */}
            <path d={SHAPES[r.shape]} fill="var(--text)" opacity="0.35" clipPath="url(#asteroid-shade)" />
            {/* a couple of craters so the bigger rocks read as rock, not blobs */}
            {r.s >= 18 && (
              <>
                <ellipse cx="38" cy="46" rx="8" ry="6" fill="var(--ink)" opacity="0.35" />
                <ellipse cx="66" cy="44" rx="5" ry="4" fill="var(--ink)" opacity="0.3" />
                <ellipse cx="56" cy="62" rx="4" ry="3" fill="var(--text)" opacity="0.25" />
              </>
            )}
          </svg>
        </span>
      ))}
    </div>
  );
}
