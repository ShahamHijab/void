"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { LOOKS } from "@/lib/presets";
import { useExperience } from "../ExperienceContext";
import { SceneFrame } from "../ui/SceneFrame";
import { STILL_P, shotIndex } from "../three/timeline";

const RunwayScene = dynamic(() => import("../three/RunwayScene"), { ssr: false });

const TOTAL_SECONDS = 74;
const pad = (n: number, l = 2) => String(Math.floor(n)).padStart(l, "0");

export function Runway() {
  const { plain, reduce, low } = useExperience();
  const pinned = !plain && !reduce;
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const flash = useRef(0);
  const flashEl = useRef<HTMLDivElement>(null);
  const tcEl = useRef<HTMLSpanElement>(null);
  const barEl = useRef<HTMLSpanElement>(null);
  const [shot, setShot] = useState(0);
  const [still, setStill] = useState(0);

  // Pinned mode: scroll position drives the film. Otherwise the visitor picks stills.
  useEffect(() => {
    if (!pinned) {
      progress.current = STILL_P[still];
      setShot(shotIndex(STILL_P[still]));
      return;
    }
    let raf = 0;
    const tick = () => {
      const el = section.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const total = Math.max(1, r.height - window.innerHeight);
        progress.current = Math.min(1, Math.max(0, -r.top / total));
      }
      const p = progress.current;
      if (flashEl.current) flashEl.current.style.opacity = String(flash.current * 0.85);
      if (barEl.current) barEl.current.style.transform = `scaleX(${p})`;
      if (tcEl.current) {
        const s = p * TOTAL_SECONDS;
        tcEl.current.textContent = `00:${pad(s / 60)}:${pad(s % 60)}:${pad((s % 1) * 24)}`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pinned, still]);

  const current = shot < 3 ? LOOKS[shot] : null;

  return (
    <>
      <section
        ref={section}
        id="runway"
        className={`runway ${pinned ? "runway--pinned" : "runway--still"}`}
        aria-labelledby="runway-title"
      >
        <a className="skip-inline" href="#look-notes">Skip the runway presentation</a>
        <div className="runway-sticky">
          <SceneFrame
            className="runway-stage"
            always={pinned}
            label="A cinematic runway show. Three faceless mannequins walk toward the camera under spotlights, wearing the three designs: an open printed abaya, a cropped shirt with a patchwork maxi skirt, and an asymmetric tunic over wide-leg trousers. Written descriptions of each look follow below."
            fallback={
              <div className="runway-poster">
                {LOOKS.map((l) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={l.id} className="poster-img" src={l.sketch} alt={l.sketchAlt} loading="lazy" />
                ))}
              </div>
            }
          >
            {(active) => (
              <RunwayScene
                progress={progress}
                flash={flash}
                motion={!reduce}
                low={low}
                active={active}
                instant={!pinned}
                onShot={setShot}
              />
            )}
          </SceneFrame>

          <div className="letterbox letterbox--top" aria-hidden="true" />
          <div className="letterbox letterbox--bottom" aria-hidden="true" />
          <div className="runway-flash" ref={flashEl} aria-hidden="true" />

          <div className="runway-hud">
            <div className="hud-row hud-row--top" aria-hidden="true">
              <span className="rec"><i /> REC · AFTERFORM / SHOW 001</span>
              {pinned ? <span ref={tcEl} className="tc">00:00:00:00</span> : <span className="tc">STILL FRAME</span>}
            </div>

            <div className="hud-row hud-row--bottom">
              <div className="hud-look" aria-live="polite" aria-atomic="true">
                <p className="eyebrow">
                  {current ? `LOOK ${current.n} / 003 · ${current.type}` : "FINALE · ENSEMBLE"}
                </p>
                <h2 id="runway-title" className="runway-title">
                  {current ? current.title : <>NOT MADE TO <em>FIT IN.</em></>}
                </h2>
              </div>
              {pinned ? (
                <p className="hud-scroll" aria-hidden="true">SCROLL TO WALK ↓</p>
              ) : (
                <div className="seg seg--on-dark" role="group" aria-label="Choose a look">
                  {[...LOOKS.map((l) => `Look ${l.n}`), "Ensemble"].map((label, i) => (
                    <button key={label} type="button" className="seg-btn" aria-pressed={still === i} onClick={() => setStill(i)}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {pinned ? <span className="runway-bar" aria-hidden="true"><span ref={barEl} /></span> : null}
        </div>
      </section>

      <section className="notes" id="look-notes" aria-labelledby="notes-title">
        <div className="section-head">
          <p className="eyebrow reveal">03b / LOOK NOTES</p>
          <h2 id="notes-title" className="display display--sm reveal">The show, <em>in words.</em></h2>
        </div>
        <ol className="notes-list">
          {LOOKS.map((l) => (
            <li key={l.id} className="reveal">
              <span className="notes-n">{l.n}</span>
              <div>
                <h3>{l.title}</h3>
                <p className="notes-type">{l.type}</p>
                <p>{l.body}</p>
                <div className="notes-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.sketch} alt={l.sketchAlt} loading="lazy" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.photo} alt={l.photoAlt} loading="lazy" />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
