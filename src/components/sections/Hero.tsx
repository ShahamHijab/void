"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PRESET_LIST } from "@/lib/presets";
import { useExperience } from "../ExperienceContext";
import { SceneFrame } from "../ui/SceneFrame";
import { StaticFigure } from "../ui/StaticFigure";

const HeroScene = dynamic(() => import("../three/HeroScene"), { ssr: false });

export function Hero() {
  const { plain, reduce, low } = useExperience();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const scroll = useRef(0);
  const root = useRef<HTMLElement>(null);
  const preset = PRESET_LIST[idx];

  // the hero re-casts itself in every material; there's a pause control (WCAG 2.2.2)
  useEffect(() => {
    if (reduce || paused) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIdx((i) => (i + 1) % PRESET_LIST.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [reduce, paused]);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      raf = 0;
      const h = root.current?.offsetHeight ?? window.innerHeight;
      scroll.current = Math.min(1, Math.max(0, window.scrollY / h));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(on); };
    on();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section ref={root} className="hero" id="top" aria-labelledby="hero-title" data-plain={plain}>
      <SceneFrame
        className="hero-stage"
        label={`A faceless mannequin in a sculptural gown. Its material keeps changing between liquid chrome, silk, glass, obsidian and molten gold. Currently ${preset.name.toLowerCase()}.`}
        fallback={<StaticFigure preset={preset.id} className="hero-figure" />}
      >
        {(active) => <HeroScene preset={preset.id} motion={!reduce} low={low} active={active} scroll={scroll} />}
      </SceneFrame>

      <div className="hero-shade" aria-hidden="true" />

      <div className="hero-ui">
        <p className="eyebrow reveal">COLLECTION 001 — AFTERFORM</p>
        <h1 id="hero-title" className="hero-title" aria-label="VOID — form beyond form">
          <svg className="hero-word" viewBox="0 0 1000 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
            <text x="0" y="228" textLength="1000" lengthAdjust="spacingAndGlyphs">VOID</text>
          </svg>
        </h1>
        <div className="hero-bottom">
          <p className="hero-tagline">
            Clothing for the <em>unimagined</em> self.
          </p>
          <div className="hero-cta">
            <a className="btn btn--solid" href="#runway">Enter the runway</a>
            <a className="btn" href="#lab">Transform the material</a>
          </div>
        </div>
      </div>

      <div className="hero-hud">
        <p aria-live="off">
          <span className="hud-n">0{idx + 1}/0{PRESET_LIST.length}</span>
          <span className="hud-name">{preset.name}</span>
          <span className="hud-sub">{preset.label}</span>
        </p>
        {!reduce && !plain ? (
          <button type="button" className="chip" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            <span className="chip-long">{paused ? "Resume material cycle" : "Pause material cycle"}</span>
            <span className="chip-short" aria-hidden="true">{paused ? "Resume" : "Pause"}</span>
          </button>
        ) : null}
      </div>
      {!plain ? <p className="hero-hint" aria-hidden="true">MOVE YOUR CURSOR — THE METAL RESPONDS</p> : null}

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              LIQUID CHROME ✦ SCULPTURAL FABRIC ✦ FORM BEYOND FORM ✦ AFTERFORM / 001 ✦ NOT MADE TO FIT IN ✦&nbsp;
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
