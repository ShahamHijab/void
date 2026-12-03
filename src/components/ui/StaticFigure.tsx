"use client";

import { useId } from "react";
import { PRESETS, type PresetId } from "@/lib/presets";
import { MANTLE_PROFILE, TORSO_PROFILE, gownPoint } from "../three/shape";

const X = (x: number) => 200 + x * 245;
const Y = (y: number) => 860 - y * 245;

function silhouette() {
  // torso outline (left side up, right side down)
  const left = TORSO_PROFILE.map(([r, y]) => `${X(-r).toFixed(1)},${Y(y).toFixed(1)}`);
  const right = [...TORSO_PROFILE].reverse().map(([r, y]) => `${X(r).toFixed(1)},${Y(y).toFixed(1)}`);
  const torso = `M${left.join(" L")} L${right.join(" L")} Z`;

  // gown outline from the true 3D formula, seen from the front
  const L: string[] = [];
  const R: string[] = [];
  const H: string[] = [];
  const n = 40;
  for (let j = 0; j <= n; j++) {
    const v = j / n;
    const a = gownPoint(-Math.PI / 2, v);
    const b = gownPoint(Math.PI / 2, v);
    L.push(`${X(a[0]).toFixed(1)},${Y(a[1]).toFixed(1)}`);
    R.push(`${X(b[0]).toFixed(1)},${Y(b[1]).toFixed(1)}`);
  }
  for (let i = 0; i <= 30; i++) {
    const th = -Math.PI / 2 + (i / 30) * Math.PI;
    const p = gownPoint(th, 1);
    H.push(`${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`);
  }
  const gown = `M${L.join(" L")} L${H.join(" L")} L${R.reverse().join(" L")} Z`;

  // outer edge follows the real mantle profile; inner edge hugs the neck/shoulders a little lower
  const mantleSide = (sx: number) => {
    const outer = MANTLE_PROFILE.map(([r, y]) => `${X(sx * r * 1.04).toFixed(1)},${Y(y).toFixed(1)}`);
    const inner = [...MANTLE_PROFILE].reverse().map(([r, y]) => `${X(sx * r * 0.42).toFixed(1)},${Y(y - 0.1).toFixed(1)}`);
    return `M${outer.join(" L")} L${inner.join(" L")} Z`;
  };

  return { torso, gown, mantleL: mantleSide(-1), mantleR: mantleSide(1) };
}

const SHAPES = silhouette();

/**
 * Pure SVG mannequin. It is the first-paint poster, the WebGL-error fallback and the
 * "accessible mode" alternative, so it re-skins itself from the same presets as the 3D scene.
 */
export function StaticFigure({ preset, title, className }: { preset: PresetId; title?: string; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const p = PRESETS[preset];
  const fill = `url(#g${uid})`;
  const limb = (x1: number, y1: number, x2: number, y2: number, w: number) => (
    <line x1={X(x1)} y1={Y(y1)} x2={X(x2)} y2={Y(y2)} stroke={fill} strokeWidth={w} strokeLinecap="round" />
  );
  return (
    <svg className={className} viewBox="0 0 400 900" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} preserveAspectRatio="xMidYMax meet">
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="870">
          <stop offset="0" stopColor={p.stops[0]} style={{ transition: "stop-color .9s" }} />
          <stop offset=".38" stopColor={p.stops[1]} style={{ transition: "stop-color .9s" }} />
          <stop offset=".72" stopColor={p.stops[2]} style={{ transition: "stop-color .9s" }} />
          <stop offset="1" stopColor={p.stops[3]} style={{ transition: "stop-color .9s" }} />
        </linearGradient>
        <linearGradient id={`s${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".42" stopColor="#fff" stopOpacity=".5" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`f${uid}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor={p.stops[1]} stopOpacity=".35" />
          <stop offset="1" stopColor={p.stops[1]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="868" rx="190" ry="22" fill={`url(#f${uid})`} />
      {/* legs */}
      {limb(-0.115, 1.5, -0.115, 0.82, 40)}
      {limb(0.115, 1.5, 0.115, 0.82, 40)}
      {limb(-0.115, 0.82, -0.115, 0.14, 22)}
      {limb(0.115, 0.82, 0.115, 0.14, 22)}
      <path d={`M${X(-0.145)},${Y(0.17)} Q${X(-0.15)},${Y(0.03)} ${X(-0.115)},${Y(0.0)} Q${X(-0.085)},${Y(0.03)} ${X(-0.09)},${Y(0.17)}Z M${X(0.145)},${Y(0.17)} Q${X(0.15)},${Y(0.03)} ${X(0.115)},${Y(0.0)} Q${X(0.085)},${Y(0.03)} ${X(0.09)},${Y(0.17)}Z`} fill={fill} />
      {/* arms */}
      {limb(-0.33, 2.62, -0.38, 2.12, 30)}
      {limb(0.33, 2.62, 0.38, 2.12, 30)}
      {limb(-0.38, 2.12, -0.41, 1.66, 22)}
      {limb(0.38, 2.12, 0.41, 1.66, 22)}
      {/* neck + head */}
      <rect x={X(-0.06)} y={Y(3.05)} width={X(0.06) - X(-0.06)} height={Y(2.78) - Y(3.05)} rx="14" fill={fill} />
      <ellipse cx={X(0)} cy={Y(3.14)} rx={0.17 * 245} ry={0.245 * 245} fill={fill} />
      {/* body */}
      <path d={SHAPES.torso} fill={fill} />
      <path d={SHAPES.gown} fill={fill} />
      <path d={SHAPES.gown} fill={`url(#s${uid})`} />
      <path d={SHAPES.mantleL} fill={fill} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
      <path d={SHAPES.mantleR} fill={fill} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
      <ellipse cx="200" cy={Y(2.3)} rx="188" ry="46" fill="none" stroke={p.stops[0]} strokeOpacity=".35" strokeWidth="1.5" transform={`rotate(-14 200 ${Y(2.3)})`} />
    </svg>
  );
}
