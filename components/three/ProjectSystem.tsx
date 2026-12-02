"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { proceduralHead } from "@/lib/pointCloud";
import { usePrefersReducedMotion } from "@/hooks/usePointer";
import { ProjectPlanets, type PlanetSpec } from "@/components/three/ProjectPlanets";

interface Props {
  planets: PlanetSpec[];
  hovered: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

/** A smaller point-cloud head that the project planets orbit */
function Head({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<THREE.Points>(null);
  // shrink with the planets in narrow (phone) canvases
  const { size } = useThree();
  const fit = THREE.MathUtils.clamp(size.width / size.height / 1.6, 0.6, 1);
  const geometry = useMemo(() => {
    const cloud = proceduralHead(9000);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cloud.colors, 3));
    return g;
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = Math.sin(t * 0.35) * 0.35;
    ref.current.rotation.x = Math.sin(t * 0.23) * 0.05;
  });

  return (
    <points ref={ref} geometry={geometry} position={[0, 0.15 * fit, 0]} scale={0.95 * fit}>
      <pointsMaterial size={0.018} vertexColors transparent opacity={0.9} depthWrite={false} sizeAttenuation />
    </points>
  );
}

function Scene({ reducedMotion, ...planetProps }: Props & { reducedMotion: boolean }) {
  const front = useRef({ pos: new THREE.Vector3(), active: false });
  return (
    <>
      <Head reducedMotion={reducedMotion} />
      <ProjectPlanets {...planetProps} reducedMotion={reducedMotion} frontRef={front} />
    </>
  );
}

export function ProjectSystem(props: Props) {
  const reducedMotion = usePrefersReducedMotion();
  return (
    <Canvas camera={{ position: [0, 0.6, 5.6], fov: 36 }} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }} aria-hidden="true">
      <Scene {...props} reducedMotion={reducedMotion} />
    </Canvas>
  );
}
