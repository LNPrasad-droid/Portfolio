"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { GROUND_STATION, formatLatLon } from "@/lib/orbit";
import { useTelemetry, useSimSpeed, formatCountdown, formatUtc } from "@/hooks/useTelemetry";
import { live, setSpeed } from "@/lib/simClock";
import type { CameraMode } from "@/components/three/GroundStationGlobe";
import { cn } from "@/lib/utils";

const GroundStationGlobe = dynamic(
  () => import("@/components/three/GroundStationGlobe").then((m) => m.GroundStationGlobe),
  { ssr: false, loading: () => <GlobePlaceholder /> },
);

function GlobePlaceholder() {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full p-10 opacity-60" aria-hidden="true">
      <circle cx="100" cy="100" r="70" fill="#13283d" stroke="#2c4561" />
      {[-45, -15, 15, 45].map((y) => (
        <ellipse key={y} cx="100" cy={100 + y} rx={Math.sqrt(70 * 70 - y * y)} ry="6" fill="none" stroke="#2c4561" />
      ))}
    </svg>
  );
}

const SPEEDS = [
  { value: 1, label: "Live" },
  { value: 60, label: "60×" },
  { value: 600, label: "600×" },
] as const;

function Telemetry({ mode, setMode }: { mode: CameraMode; setMode: (m: CameraMode) => void }) {
  const t = useTelemetry();
  const speed = useSimSpeed();

  const passText = !t
    ? "Calculating orbit"
    : t.inView
      ? "In view now, downlink open"
      : t.nextPassAt
        ? `Next pass in ${formatCountdown(t.nextPassAt - t.now)} (${formatUtc(t.nextPassAt, false)} UTC)`
        : "No pass in the next 48 h";

  return (
    <div className="border-t border-line pt-4">
      <dl className="data grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[13px]">
        <dt className="text-text-muted">{speed > 1 ? "Sim UTC" : "UTC"}</dt>
        <dd className="tabular-nums">
          {t ? formatUtc(t.now) : "--:--:--"}
          {speed > 1 && <span className="ml-2 text-band-thermal">{speed}× time-lapse</span>}
        </dd>
        <dt className="text-text-muted">Satellite</dt>
        <dd className="tabular-nums">{t ? formatLatLon(t.satellite) : "-"}</dd>
        <dt className="text-text-muted">Sun overhead</dt>
        <dd className="tabular-nums">{t ? formatLatLon(t.subsolar) : "-"}</dd>
        <dt className="text-text-muted">{GROUND_STATION.name}</dt>
        <dd className={cn(t?.inView && "text-signal")} aria-live={speed > 1 ? "off" : "polite"}>
          {passText}
        </dd>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex items-center gap-1" role="group" aria-label="Simulation speed">
          {SPEEDS.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={speed === s.value}
              onClick={() => (s.value === 1 ? live() : setSpeed(s.value))}
              className={cn(
                "data rounded-sm border px-2.5 py-1.5 text-xs transition-colors",
                speed === s.value ? "border-text bg-text text-ink" : "border-line-strong text-text-muted hover:text-text",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-2 text-xs text-text-muted">
          <span className="h-0.5 w-5 bg-band-thermal" aria-hidden="true" /> next {GROUND_STATION.name} pass
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Globe camera">
        {(
          [
            ["station", "Ground station view"],
            ["satellite", "Follow satellite"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            aria-pressed={mode === value}
            className={cn(
              "rounded-sm border px-3 py-1.5 text-sm transition-colors",
              mode === value
                ? "border-signal bg-signal text-signal-ink"
                : "border-line-strong text-text hover:border-signal",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-3 max-w-md text-xs leading-relaxed text-text-muted">
        Live sun position and Earth rotation. The satellite follows a simulated orbit with Sentinel-2 parameters
        (786 km, sun-synchronous, 10:30 descending node).
      </p>
    </div>
  );
}

/**
 * Live orbit demo for the Earth-observation projects: real sun position and
 * Earth rotation, a simulated Sentinel-2-like orbit, pass prediction and
 * time-lapse. Moved here from the hero when the site refocused on AI/ML.
 */
export function OrbitDemo() {
  const [mode, setMode] = useState<CameraMode>("station");
  const speed = useSimSpeed();

  return (
    <div className="theme-dark mt-16 grid grid-cols-1 items-center gap-8 rounded-sm p-6 sm:p-10 lg:grid-cols-[1fr_1fr]">
      <div>
        <h3 className="display text-2xl font-semibold text-text">Where the satellite data comes from</h3>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-text-muted">
          Two of these projects learn from satellite imagery. This globe shows how that data arrives: a
          Sentinel-2-like satellite on a sun-synchronous orbit, the live day/night line, and the next pass over a
          ground station in Bengaluru. Speed it up to watch a pass happen.
        </p>
        <p className="data mt-4 text-sm text-text-muted">
          {formatLatLon({ lat: GROUND_STATION.lat, lon: GROUND_STATION.lon })} ground station
        </p>
      </div>
      <div>
        <div className="relative mx-auto aspect-square w-full max-w-[420px]">
          <GroundStationGlobe mode={mode} speed={speed} />
        </div>
        <Telemetry mode={mode} setMode={setMode} />
      </div>
    </div>
  );
}
