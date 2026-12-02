"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import type { Line2 } from "three-stdlib";
import * as THREE from "three";

export interface PlanetSpec {
  id: string;
  title: string;
  color: string;
}

/** One orbit per project: different radius, tilt, speed and size */
const ORBITS = [
  { r: 1.55, tiltX: 18, tiltZ: 6, period: 16, phase: 0.3, size: 0.11 },
  { r: 1.78, tiltX: -15, tiltZ: -8, period: 21, phase: 1.7, size: 0.09 },
  { r: 2.0, tiltX: 27, tiltZ: 4, period: 13, phase: 3.1, size: 0.1 },
  { r: 2.22, tiltX: -24, tiltZ: 10, period: 25, phase: 4.4, size: 0.12 },
  { r: 2.42, tiltX: 9, tiltZ: -12, period: 18, phase: 5.5, size: 0.085 },
] as const;

const DEG = Math.PI / 180;
const RING_OPACITY = 0.55;

/**
 * Projects orbit the head like planets. Hovering one (or its button under
 * the hero) slows every orbit to a crawl, grows the planet and shows its
 * name; clicking opens the project. `frontRef` reports the planet nearest
 * the viewer so the head can fire its scan beam from it.
 */
export function ProjectPlanets({
  planets,
  hovered,
  onHover,
  onSelect,
  reducedMotion,
  frontRef,
}: {
  planets: PlanetSpec[];
  hovered: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  reducedMotion: boolean;
  frontRef: React.RefObject<{ pos: THREE.Vector3; active: boolean }>;
}) {
  const { size } = useThree();
  // Keep the system inside narrow (portrait) canvases
  const fit = THREE.MathUtils.clamp(size.width / size.height / 1.6, 0.5, 1);

  const eulers = useMemo(() => ORBITS.map((o) => new THREE.Euler(o.tiltX * DEG, 0, o.tiltZ * DEG)), []);

  // Orbit paths: screen-space lines (Line2) so they keep a visible width on
  // high-density phone screens, where 1px WebGL lines nearly vanish
  const ringPoints = useMemo(
    () =>
      ORBITS.map((o) => {
        const pts: [number, number, number][] = [];
        for (let i = 0; i <= 160; i++) {
          const a = (i / 160) * Math.PI * 2;
          pts.push([Math.cos(a) * o.r, 0, Math.sin(a) * o.r]);
        }
        return pts;
      }),
    [],
  );
  const ringRefs = useRef<(Line2 | null)[]>([]);

  // Ease to half speed while the pointer is anywhere over the canvas, so
  // moving planets are easy to aim at; hovering one slows to a crawl
  const near = useRef(false);
  const events = useThree((s) => s.events);
  useEffect(() => {
    const el = events.connected as HTMLElement | undefined;
    if (!el) return;
    const enter = () => (near.current = true);
    const leave = () => (near.current = false);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    };
  }, [events.connected]);

  const planetRefs = useRef<(THREE.Group | null)[]>([]);
  const angles = useRef(ORBITS.map((o) => o.phase));
  const speed = useRef(1);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // ease all orbits down to a crawl while something is hovered
    const target = hovered ? 0.12 : near.current ? 0.5 : 1;
    speed.current += (target - speed.current) * (1 - Math.exp(-dt * 5));

    let best = -Infinity;
    planets.forEach((p, i) => {
      const o = ORBITS[i % ORBITS.length];
      if (!reducedMotion) angles.current[i] += ((dt * Math.PI * 2) / o.period) * speed.current;
      const a = angles.current[i];
      tmp.set(Math.cos(a) * o.r, 0, Math.sin(a) * o.r).applyEuler(eulers[i % eulers.length]).multiplyScalar(fit);
      const g = planetRefs.current[i];
      if (g) {
        g.position.copy(tmp);
        const s = hovered === p.id ? 1.7 : 1;
        const cur = g.scale.x;
        g.scale.setScalar(cur + (s - cur) * (1 - Math.exp(-dt * 10)));
      }
      if (tmp.z > best) {
        best = tmp.z;
        frontRef.current.pos.copy(tmp);
      }
      const ring = ringRefs.current[i];
      if (ring) ring.material.opacity = hovered === p.id ? 0.95 : hovered ? 0.2 : RING_OPACITY;
    });
    frontRef.current.active = best > 0.6 * fit;
  });

  return (
    <>
      {/* soft key light so planets read as lit spheres, not flat discs */}
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 2.5, 4]} intensity={2.4} />

      {planets.map((p, i) => (
        <group key={`ring-${p.id}`} rotation={eulers[i % eulers.length]} scale={fit}>
          <Line
            ref={(el: Line2 | null) => {
              ringRefs.current[i] = el;
            }}
            points={ringPoints[i % ringPoints.length]}
            color="#9a9a94"
            lineWidth={1.25}
            dashed
            dashSize={0.06}
            gapSize={0.06}
            transparent
            opacity={RING_OPACITY}
            depthWrite={false}
          />
        </group>
      ))}

      {planets.map((p, i) => {
        const o = ORBITS[i % ORBITS.length];
        const isHovered = hovered === p.id;
        return (
          <group
            key={p.id}
            ref={(el: THREE.Group | null) => {
              planetRefs.current[i] = el;
            }}
          >
            {/* planet + soft glow */}
            <mesh>
              <sphereGeometry args={[o.size, 32, 32]} />
              <meshStandardMaterial color={p.color} roughness={0.55} metalness={0.1} emissive={p.color} emissiveIntensity={isHovered ? 0.35 : 0.08} />
            </mesh>
            <mesh scale={1.55}>
              <sphereGeometry args={[o.size, 24, 24]} />
              <meshBasicMaterial color={p.color} transparent opacity={isHovered ? 0.22 : 0.08} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
            {/* larger invisible hit area, easier to tap */}
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                onHover(p.id);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                onHover(null);
                document.body.style.cursor = "";
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(p.id);
              }}
            >
              <sphereGeometry args={[Math.max(o.size * 2.6, 0.26), 16, 16]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {isHovered && (
              <Html center position={[0, o.size * 2.6 + 0.08, 0]} style={{ pointerEvents: "none" }} zIndexRange={[20, 0]}>
                <span className="block rounded-sm border border-white/15 bg-black/80 px-2 py-1 text-xs whitespace-nowrap text-white">
                  {p.title}
                </span>
              </Html>
            )}
          </group>
        );
      })}
    </>
  );
}
