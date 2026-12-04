"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { LOOKS, OUTFITS, PRESETS, PRESET_LIST } from "@/lib/presets";
import type { FinishId, OutfitId, PresetId } from "@/lib/presets";
import { vars } from "@/lib/css";
import { useExperience } from "../ExperienceContext";
import { SceneFrame } from "../ui/SceneFrame";
import { StaticFigure } from "../ui/StaticFigure";
import type { LabView } from "../three/LabScene";

const LabScene = dynamic(() => import("../three/LabScene"), { ssr: false });

const VIEWS: { id: LabView; label: string }[] = [
  { id: "full", label: "Full" },
  { id: "bust", label: "Bodice" },
  { id: "hem", label: "Hem" },
];

interface FinishOption { id: FinishId; name: string; label: string; stops: [string, string, string, string] }
const AS_DESIGNED: FinishOption = { id: "fabric", name: "AS DESIGNED", label: "Real fabrics", stops: ["#eadfc7", "#9a7a5e", "#3b2219", "#cdbb9a"] };

export function Lab() {
  const { labOutfit, labFinish, setLab, setLabFinish, plain, reduce, low } = useExperience();
  const isDesign = labOutfit !== "gown";
  const look = LOOKS.find((l) => l.outfit === labOutfit);
  // the concept gown has no "real fabric" state, and the designs always have one
  const finish: FinishId = isDesign ? labFinish : labFinish === "fabric" ? "mercury" : labFinish;
  const scenePreset: PresetId = finish === "fabric" ? "mercury" : finish;
  const showSketch = plain && isDesign && !!look;
  const finishes: FinishOption[] = plain && isDesign
    ? [AS_DESIGNED]
    : [...(isDesign ? [AS_DESIGNED] : []), ...PRESET_LIST.map((m) => ({ id: m.id as FinishId, name: m.name, label: m.label, stops: m.stops }))];
  const pickOutfit = (id: OutfitId) => setLab(id, id === "gown" ? (labFinish === "fabric" ? "mercury" : labFinish) : "fabric");
  const [melt, setMelt] = useState(50);
  const [view, setView] = useState<LabView>("full");
  const rot = useRef(0);
  const angle = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number } | null>(null);
  const group = useRef<HTMLDivElement>(null);
  const p = PRESETS[scenePreset];
  const stageName = finish === "fabric" && look ? look.title : `${p.name} FINISH`;

  const syncSlider = () => {
    if (!angle.current) return;
    const deg = (((rot.current * 180) / Math.PI) % 360 + 360) % 360;
    angle.current.value = String(Math.round(deg));
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (plain) return;
    drag.current = { x: e.clientX };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    rot.current += (e.clientX - drag.current.x) * 0.011;
    drag.current.x = e.clientX;
    syncSlider();
  };
  const up = () => { drag.current = null; };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (plain) return;
    if (e.key === "ArrowLeft") { rot.current -= 0.18; syncSlider(); e.preventDefault(); }
    if (e.key === "ArrowRight") { rot.current += 0.18; syncSlider(); e.preventDefault(); }
  };

  // radio-group keyboard behaviour for the material picker
  const groupKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const dirs: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (!(e.key in dirs)) return;
    e.preventDefault();
    const i = Math.max(0, finishes.findIndex((x) => x.id === finish));
    const next = finishes[(i + dirs[e.key] + finishes.length) % finishes.length];
    setLabFinish(next.id);
    requestAnimationFrame(() => {
      group.current?.querySelector<HTMLButtonElement>(`[data-id="${next.id}"]`)?.focus();
    });
  };

  return (
    <section className="lab" id="lab" aria-labelledby="lab-title">
      <div className="section-head">
        <p className="eyebrow reveal">02 / MATERIAL LAB</p>
        <h2 id="lab-title" className="display reveal">
          NOTHING<br />IS <em>EVER</em> SOLID.
        </h2>
      </div>

      <div className="lab-layout">
        <div
          className="lab-stage"
          tabIndex={plain ? -1 : 0}
          role="group"
          aria-label={plain ? "Mannequin preview" : "Interactive 3D mannequin. Drag sideways, or use the left and right arrow keys, to rotate it."}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={key}
          data-plain={plain}
        >
          <SceneFrame
            className="lab-scene"
            label={
              finish === "fabric" && look
                ? `Mannequin wearing ${look.title.toLowerCase()}. ${look.body}`
                : `Mannequin wearing ${isDesign && look ? look.title.toLowerCase() : "the concept gown"} cast in ${p.name.toLowerCase()} — ${p.label.toLowerCase()}.`
            }
            fallback={
              showSketch && look ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="lab-sketch" src={look.sketch} alt={look.sketchAlt} />
              ) : (
                <StaticFigure preset={scenePreset} className="lab-figure" />
              )
            }
          >
            {(active) => (
              <LabScene preset={scenePreset} melt={melt / 100} motion={!reduce} low={low} active={active} rot={rot} view={view} outfit={labOutfit} finish={finish} />
            )}
          </SceneFrame>
          <div className="stage-label" aria-hidden="true"><span>OBJECT / {isDesign && look ? look.n : "000"}</span><span>{stageName}</span></div>
          {!plain ? <p className="stage-hint" aria-hidden="true">DRAG ↔ TO ROTATE · HOVER TO DISTURB</p> : null}
          <span className="stage-cross" aria-hidden="true">+</span>
        </div>

        <div className="lab-panel">
          <p className="lab-note" aria-live="polite" aria-atomic="true">
            <strong>{finish === "fabric" && look ? look.title : p.name}</strong>
            {finish === "fabric" && look ? look.body : p.note}
          </p>

          <div className="field">
            <span className="field-label" id="garment-label">Garment</span>
            <div className="seg seg--wrap" role="radiogroup" aria-labelledby="garment-label">
              {OUTFITS.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={labOutfit === o.id} className="seg-btn" onClick={() => pickOutfit(o.id)} title={o.sub}>
                  {o.name}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label" id="mat-label">{isDesign ? "Finish" : "Material"}</span>
            <div ref={group} className="mats" role="radiogroup" aria-labelledby="mat-label" onKeyDown={groupKey}>
              {finishes.map((m, i) => {
                const on = m.id === finish;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on ? 0 : -1}
                    data-id={m.id}
                    className="mat"
                    onClick={() => setLabFinish(m.id)}
                  >
                    <i className="swatch" style={vars({ "--a": m.stops[0], "--b": m.stops[1], "--c": m.stops[2], "--e": m.stops[3] })} aria-hidden="true" />
                    <span className="mat-n" aria-hidden="true">0{i + 1}</span>
                    <span className="mat-name">{m.name}</span>
                    <span className="mat-sub">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="melt">Fluidity <output htmlFor="melt">{melt}%</output></label>
            <input id="melt" className="range" type="range" min={0} max={100} value={melt} onChange={(e) => setMelt(Number(e.target.value))} aria-describedby="melt-help" />
            <p id="melt-help" className="help">{plain ? "Not used in accessible mode." : finish === "fabric" ? "Applies once you switch to a liquid finish." : "From still sculpture to flowing metal."}</p>
          </div>

          {!plain ? (
            <>
              <div className="field">
                <label className="field-label" htmlFor="angle">Rotate</label>
                <input
                  id="angle" ref={angle} className="range" type="range" min={0} max={360} defaultValue={0}
                  onChange={(e) => { rot.current = (Number(e.target.value) * Math.PI) / 180; }}
                />
              </div>
              <div className="field">
                <span className="field-label" id="view-label">Camera</span>
                <div className="seg" role="radiogroup" aria-labelledby="view-label">
                  {VIEWS.map((v) => (
                    <button key={v.id} type="button" role="radio" aria-checked={view === v.id} className="seg-btn" onClick={() => setView(v.id)}>
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {finish === "fabric" && look ? (
            <dl className="specs" aria-label="Design details">
              {look.facts.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd className="spec-txt">{v}</dd></div>))}
            </dl>
          ) : (
            <dl className="specs" aria-label="Surface properties">
              <div><dt>Metalness</dt><dd>{p.metalness.toFixed(2)}</dd></div>
              <div><dt>Roughness</dt><dd>{p.roughness.toFixed(2)}</dd></div>
              <div><dt>Transmission</dt><dd>{p.transmission.toFixed(2)}</dd></div>
              <div><dt>Iridescence</dt><dd>{p.iridescence.toFixed(2)}</dd></div>
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
