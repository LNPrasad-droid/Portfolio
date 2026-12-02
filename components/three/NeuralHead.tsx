"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { proceduralHead, type PointCloud } from "@/lib/pointCloud";
import { usePrefersReducedMotion } from "@/hooks/usePointer";
import { ProjectPlanets, type PlanetSpec } from "@/components/three/ProjectPlanets";

const SIGNAL = new THREE.Color("#ffffff");
const ORBIT_RADIUS = 1.65;
const ORBIT_TILT = THREE.MathUtils.degToRad(24);
const ORBIT_PERIOD_S = 11;
const TRAIL = 70;
const MAX_YAW = THREE.MathUtils.degToRad(32);
const MAX_PITCH = THREE.MathUtils.degToRad(16);

// ---------------------------------------------------------------------------
// Shader: points assemble from a scattered sphere, shimmer, and glow where the
// satellite's scan beam lands.
// ---------------------------------------------------------------------------
const vertexShader = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aColor;
  attribute float aRand;
  uniform float uTime;
  uniform float uIntro;
  uniform vec3 uScan;
  uniform float uScanStrength;
  uniform float uSize;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vGlow;

  void main() {
    float t = clamp((uIntro - aRand * 0.35) / 0.65, 0.0, 1.0);
    t = 1.0 - pow(1.0 - t, 3.0);
    vec3 p = mix(aStart, position, t);
    p += 0.006 * vec3(sin(uTime * 1.7 + aRand * 31.0), cos(uTime * 1.3 + aRand * 17.0), 0.0);

    float d = distance(p, uScan);
    vGlow = uScanStrength * smoothstep(0.42, 0.0, d);
    vColor = aColor;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (1.0 + vGlow * 2.2) * uPixelRatio / -mv.z;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uSignal;
  varying vec3 vColor;
  varying float vGlow;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float alpha = smoothstep(0.5, 0.1, r);
    vec3 color = mix(vColor, uSignal, clamp(vGlow, 0.0, 1.0));
    gl_FragColor = vec4(color * 1.25, alpha * (0.95 + vGlow * 0.05));
  }
`;

// ---------------------------------------------------------------------------
// Photo mode: the portrait itself, treated as an artistic monochrome print.
// A slight face-shaped bulge gives real depth when it tilts; it "develops"
// out of noise on load, breathes, carries film grain, catches a sheen that
// follows the tilt, and lights up where the satellite's scan lands.
// ---------------------------------------------------------------------------
const photoVertex = /* glsl */ `
  uniform float uDepth;
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vec2 c = (uv - vec2(0.55, 0.64)) / vec2(0.26, 0.32);
    float b = max(0.0, 1.0 - dot(c, c));
    vec3 p = position + vec3(0.0, 0.0, b * b * uDepth);
    vPos = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const photoFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uIntro;
  uniform vec3 uScan;
  uniform float uScanStrength;
  uniform vec2 uTilt;
  uniform float uAspect;
  varying vec2 vUv;
  varying vec3 vPos;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    // breathing: a very slow push-in on the image inside its frame
    float zoom = 1.0 + 0.018 * (0.5 + 0.5 * sin(uTime * 0.5));
    vec2 uv = (vUv - vec2(0.55, 0.64)) / zoom + vec2(0.55, 0.64);
    vec3 src = texture2D(uMap, uv).rgb;
    float g = dot(src, vec3(0.299, 0.587, 0.114));
    g = pow(clamp(g, 0.0, 1.0), 0.72);          // lift mid-tones (faces)
    g = smoothstep(0.02, 0.98, g);              // gentle print contrast
    g += (hash(vUv * vec2(900.0, 1100.0) + fract(uTime * 7.0)) - 0.5) * 0.08;

    // sheen that follows the tilt
    vec2 lp = vec2(0.5 - uTilt.x * 1.2, 0.55 + uTilt.y * 1.2);
    g += 0.14 * smoothstep(0.55, 0.0, distance(vUv, lp));

    // scan: a bright spot plus a horizontal scan line through it
    float spot = smoothstep(0.32, 0.0, distance(vPos, uScan));
    float line = smoothstep(0.012, 0.0, abs(vPos.y - uScan.y));
    g += uScanStrength * (spot * 0.35 + line * 0.5);

    // develop: dots grow out of noise, then fill into the full image
    vec2 grid = vec2(70.0, 70.0 * uAspect);
    float n = hash(floor(vUv * grid));
    float vis = smoothstep(n - 0.08, n + 0.02, uIntro * 1.12);
    float dotMask = 1.0 - step(0.5 * vis + 0.08, length(fract(vUv * grid) - 0.5));
    float developed = mix(dotMask * vis, 1.0, smoothstep(0.75, 1.0, uIntro));

    // frame: a circle just inside the original crop ring, with a soft edge
    float rr = length(vUv - 0.5) * 2.0;
    float frame = 1.0 - smoothstep(0.925, 0.95, rr);

    // vignette: edges fall away into the black stage
    float vig = smoothstep(1.0, 0.3, length(vUv - vec2(0.53, 0.6)) * 1.6);
    g *= mix(0.6, 1.0, vig);

    float alpha = frame * developed;
    if (alpha < 0.02) discard;
    vec3 col = mix(vec3(0.035), vec3(0.965, 0.955, 0.93), clamp(g, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
  }
`;

const PHOTO_HEIGHT = 2.75;

function buildPhoto(tex: THREE.Texture) {
  const img = tex.image as HTMLImageElement;
  const aspect = img.naturalHeight / img.naturalWidth; // h / w
  const h = PHOTO_HEIGHT;
  const w = h / aspect;
  const geometry = new THREE.PlaneGeometry(w, h, 96, Math.round(96 * aspect));
  geometry.translate(0, 0.05, 0);
  const material = new THREE.ShaderMaterial({
    vertexShader: photoVertex,
    fragmentShader: photoFragment,
    transparent: true,
    uniforms: {
      uMap: { value: tex },
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uScan: { value: new THREE.Vector3(0, 10, 0) },
      uScanStrength: { value: 0 },
      uTilt: { value: new THREE.Vector2() },
      uAspect: { value: aspect },
      uDepth: { value: 0.22 },
    },
  });
  return { geometry, material, w, h };
}

function buildGeometry(cloud: PointCloud) {
  const g = new THREE.BufferGeometry();
  const start = new Float32Array(cloud.count * 3);
  const rand = new Float32Array(cloud.count);
  for (let i = 0; i < cloud.count; i++) {
    // scattered start positions on a loose shell
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const rr = 2.2 + Math.random() * 1.4;
    const s = Math.sqrt(1 - u * u);
    start.set([rr * s * Math.cos(th), rr * u, rr * s * Math.sin(th)], i * 3);
    rand[i] = Math.random();
  }
  g.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
  g.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(cloud.colors, 3));
  g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
  g.computeBoundingSphere();
  return g;
}

interface PlanetProps {
  planets: PlanetSpec[];
  hovered: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

function Scene({ portrait, reducedMotion, planetProps }: { portrait?: string; reducedMotion: boolean; planetProps: PlanetProps }) {
  // the satellite owns the scan beam; planets report their front position unused
  const planetFront = useRef({ pos: new THREE.Vector3(), active: false });
  // ---- point cloud (placeholder first, portrait when it loads) -------------
  const [geometry] = useState(() => buildGeometry(proceduralHead()));
  const [material] = useState(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uIntro: { value: 0 },
          uScan: { value: new THREE.Vector3(0, 10, 0) },
          uScanStrength: { value: 0 },
          uSize: { value: 7.6 },
          uPixelRatio: { value: 1 },
          uSignal: { value: SIGNAL },
        },
      }),
  );

  // Photo mode replaces the placeholder cloud once the portrait loads
  const [photo, setPhoto] = useState<ReturnType<typeof buildPhoto> | null>(null);
  useEffect(() => {
    if (!portrait) return;
    let cancelled = false;
    new THREE.TextureLoader().load(portrait, (tex) => {
      if (cancelled) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      setPhoto(buildPhoto(tex));
    });
    return () => {
      cancelled = true;
    };
  }, [portrait]);
  useEffect(
    () => () => {
      if (!photo) return;
      photo.geometry.dispose();
      photo.material.dispose();
      (photo.material.uniforms.uMap.value as THREE.Texture).dispose();
    },
    [photo],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  // ---- satellite, trail and scan beam --------------------------------------
  const [trail] = useState(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    const colors = new Float32Array(TRAIL * 3);
    for (let i = 0; i < TRAIL; i++) {
      const f = i / (TRAIL - 1); // 0 = oldest
      colors.set([SIGNAL.r * f, SIGNAL.g * f, SIGNAL.b * f], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
  });
  const [orbitRing] = useState(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * ORBIT_RADIUS, 0, Math.sin(a) * ORBIT_RADIUS));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(g, new THREE.LineDashedMaterial({ color: "#4a4a48", dashSize: 0.06, gapSize: 0.06 }));
  });
  const [beam] = useState(() => {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    return new THREE.Line(g, new THREE.LineBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  });

  const ringRef = useRef<THREE.Line>(null);
  const trailRef = useRef<THREE.Line>(null);
  const beamRef = useRef<THREE.Line>(null);
  const headRef = useRef<THREE.Group>(null);
  const satRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const photoRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    ringRef.current?.computeLineDistances();
  }, []);

  useEffect(
    () => () => {
      [trail, orbitRing, beam].forEach((o) => {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    },
    [trail, orbitRing, beam],
  );

  // ---- cursor follow (desktop only), idle sway elsewhere -------------------
  const target = useRef({ yaw: 0, pitch: 0 });
  const canFollow = useRef(false);
  useEffect(() => {
    canFollow.current = window.matchMedia("(pointer: fine)").matches && !reducedMotion;
    const onMove = (e: PointerEvent) => {
      if (!canFollow.current) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      target.current.yaw = nx * MAX_YAW;
      target.current.pitch = ny * MAX_PITCH;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion]);

  const scanLocal = useMemo(() => new THREE.Vector3(), []);
  const scanWorld = useMemo(() => new THREE.Vector3(), []);
  const lastScanAt = useRef(-10);
  const introStart = useRef<number | null>(null);
  const vel = useRef({ yaw: 0, pitch: 0 });

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const photoMesh = photoRef.current;
    const obj: THREE.Mesh | THREE.Points | null = photoMesh ?? pointsRef.current;
    if (!obj) return;
    const u = (obj.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value = reducedMotion ? 0 : t;
    if (u.uPixelRatio) u.uPixelRatio.value = state.gl.getPixelRatio();

    // Intro: points fly in and assemble the head (the hero's one big moment)
    if (introStart.current === null) introStart.current = t;
    u.uIntro.value = reducedMotion ? 1 : Math.min(1, (t - introStart.current) / 2.2);

    // Head rotation: spring toward the cursor target; idle sway on touch
    const head = headRef.current;
    if (head) {
      const idleYaw = canFollow.current || reducedMotion ? 0 : Math.sin(t * 0.35) * 0.22;
      const idlePitch = canFollow.current || reducedMotion ? 0 : Math.sin(t * 0.27) * 0.05;
      const ty = target.current.yaw + idleYaw;
      const tp = target.current.pitch + idlePitch;
      // critically damped spring
      const k = 38;
      const c = 2 * Math.sqrt(k);
      const dt = Math.min(delta, 0.05);
      vel.current.yaw += ((ty - head.rotation.y) * k - vel.current.yaw * c) * dt;
      vel.current.pitch += ((tp - head.rotation.x) * k - vel.current.pitch * c) * dt;
      head.rotation.y += vel.current.yaw * dt;
      head.rotation.x += vel.current.pitch * dt;
      if (!reducedMotion) head.position.y = Math.sin(t * 0.8) * 0.02;
      u.uTilt?.value.set(head.rotation.y, head.rotation.x);
    }

    // Satellite on a tilted orbit around the head (world space, not the head's)
    const a = reducedMotion ? 0.6 : (t / ORBIT_PERIOD_S) * Math.PI * 2;
    const sx = Math.cos(a) * ORBIT_RADIUS;
    const sz = Math.sin(a) * ORBIT_RADIUS;
    const satPos = new THREE.Vector3(sx, -sz * Math.sin(ORBIT_TILT), sz * Math.cos(ORBIT_TILT));
    satRef.current?.position.copy(satPos);
    satRef.current?.lookAt(0, 0, 0);

    // Trail: shift and append
    const tr = trailRef.current;
    if (tr) {
      const arr = tr.geometry.getAttribute("position") as THREE.BufferAttribute;
      const buf = arr.array as Float32Array;
      if (buf[0] === 0 && buf[1] === 0 && buf[2] === 0) for (let i = 0; i < TRAIL; i++) buf.set([satPos.x, satPos.y, satPos.z], i * 3);
      buf.copyWithin(0, 3);
      buf.set([satPos.x, satPos.y, satPos.z], (TRAIL - 1) * 3);
      arr.needsUpdate = true;
    }

    // Scan: when the satellite swings in front of the face, it scans a spot
    const front = satPos.z > 0.6 && u.uIntro.value >= 1;
    if (front && t - lastScanAt.current > 1.4) {
      lastScanAt.current = t;
      if (photoMesh && photo) {
        // a spot on the face: upper-middle of the photo, on its bulge
        scanLocal.set((0.05 + (Math.random() - 0.5) * 0.28) * photo.w, (0.08 + Math.random() * 0.14) * photo.h, 0.2);
      } else {
        const pos = obj.geometry.getAttribute("position") as THREE.BufferAttribute;
        // pick a front-facing point
        for (let tries = 0; tries < 20; tries++) {
          const i = Math.floor(Math.random() * pos.count);
          if (pos.getZ(i) > 0.15) {
            scanLocal.set(pos.getX(i), pos.getY(i), pos.getZ(i));
            break;
          }
        }
      }
    }
    const since = t - lastScanAt.current;
    const strength = reducedMotion ? 0 : since < 1.1 ? Math.sin((since / 1.1) * Math.PI) : 0;
    u.uScan.value.copy(scanLocal);
    u.uScanStrength.value = strength;

    const bm = beamRef.current;
    if (bm) {
      scanWorld.copy(scanLocal);
      obj.localToWorld(scanWorld);
      const p = bm.geometry.getAttribute("position") as THREE.BufferAttribute;
      p.setXYZ(0, satPos.x, satPos.y, satPos.z);
      p.setXYZ(1, scanWorld.x, scanWorld.y, scanWorld.z);
      p.needsUpdate = true;
      (bm.material as THREE.LineBasicMaterial).opacity = strength * 0.8;
    }
  });

  return (
    <>
      <group ref={headRef}>
        {photo ? (
          <mesh ref={photoRef} geometry={photo.geometry} material={photo.material} />
        ) : (
          <points ref={pointsRef} geometry={geometry} material={material} />
        )}
      </group>

      <group rotation={[ORBIT_TILT, 0, 0]}>
        <primitive ref={ringRef} object={orbitRing} />
      </group>
      <primitive ref={trailRef} object={trail} />
      <primitive ref={beamRef} object={beam} />

      <group ref={satRef}>
        <mesh>
          <boxGeometry args={[0.07, 0.07, 0.1]} />
          <meshBasicMaterial color="#e6edf5" />
        </mesh>
        <mesh position={[0.13, 0, 0]}>
          <boxGeometry args={[0.17, 0.006, 0.07]} />
          <meshBasicMaterial color="#8a8a86" />
        </mesh>
        <mesh position={[-0.13, 0, 0]}>
          <boxGeometry args={[0.17, 0.006, 0.07]} />
          <meshBasicMaterial color="#8a8a86" />
        </mesh>
      </group>
      <ProjectPlanets {...planetProps} reducedMotion={reducedMotion} frontRef={planetFront} />
    </>
  );
}

export function NeuralHead({ portrait, ...planetProps }: { portrait?: string } & PlanetProps) {
  const reducedMotion = usePrefersReducedMotion();
  return (
    <Canvas camera={{ position: [0, -0.35, 5.0], fov: 36 }} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }} aria-hidden="true">
      <Scene portrait={portrait} reducedMotion={reducedMotion} planetProps={planetProps} />
    </Canvas>
  );
}
