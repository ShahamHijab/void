"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import type { FinishId, OutfitId } from "@/lib/presets";
import { detectLowPower, detectWebGL, usePrefersReducedMotion } from "@/lib/hooks";
import { ExperienceContext } from "./ExperienceContext";
import { Header } from "./Header";
import { Hero } from "./sections/Hero";
import { Manifesto } from "./sections/Manifesto";
import { Collection } from "./sections/Collection";
import { Lab } from "./sections/Lab";
import { Runway } from "./sections/Runway";
import { Closing } from "./sections/Closing";

export function Experience() {
  const osReduce = usePrefersReducedMotion();
  const [userPlain, setUserPlainState] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [low, setLow] = useState(false);
  const [labOutfit, setLabOutfit] = useState<OutfitId>("gown");
  const [labFinish, setLabFinishState] = useState<FinishId>("mercury");
  const setLab = useCallback((o: OutfitId, f: FinishId) => { setLabOutfit(o); setLabFinishState(f); }, []);
  const setLabFinish = useCallback((f: FinishId) => setLabFinishState(f), []);
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    document.documentElement.classList.add("js");
    setWebgl(detectWebGL());
    setLow(detectLowPower());
    try {
      if (localStorage.getItem("void-a11y") === "1") setUserPlainState(true);
    } catch { /* storage can be blocked; the default is fine */ }
  }, []);

  const setUserPlain = useCallback((v: boolean) => {
    setUserPlainState(v);
    try { localStorage.setItem("void-a11y", v ? "1" : "0"); } catch { /* ignore */ }
  }, []);

  const plain = userPlain || !webgl;
  const reduce = osReduce || userPlain;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = reduce ? "off" : "on";
    root.dataset.a11y = userPlain ? "on" : "off";
  }, [reduce, userPlain]);

  // smooth scrolling (desktop wheel only; touch stays native)
  useEffect(() => {
    if (reduce) return;
    const l = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9, anchors: true });
    lenis.current = l;
    let raf = 0;
    const tick = (t: number) => { l.raf(t); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); l.destroy(); lenis.current = null; };
  }, [reduce]);

  const onMenu = useCallback((open: boolean) => {
    if (open) lenis.current?.stop(); else lenis.current?.start();
  }, []);

  // scroll reveals
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (reduce || typeof IntersectionObserver === "undefined") {
      els.forEach((e) => e.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [reduce, plain]);

  // pointer-follow light on devices that have a real pointer
  useEffect(() => {
    if (reduce || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    let x = 50;
    let y = 40;
    const on = (e: PointerEvent) => {
      x = (e.clientX / window.innerWidth) * 100;
      y = (e.clientY / window.innerHeight) * 100;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        document.documentElement.style.setProperty("--mx", `${x}%`);
        document.documentElement.style.setProperty("--my", `${y}%`);
      });
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [reduce]);

  const value = useMemo(
    () => ({ plain, reduce, low, userPlain, setUserPlain, labOutfit, labFinish, setLab, setLabFinish }),
    [plain, reduce, low, userPlain, setUserPlain, labOutfit, labFinish, setLab, setLabFinish],
  );

  return (
    <ExperienceContext.Provider value={value}>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="intro" aria-hidden="true"><span>V<i>O</i>ID</span></div>
      <Header onMenu={onMenu} />
      <main id="main">
        <Hero />
        <Manifesto />
        <Collection />
        <Lab />
        <Runway />
        <Closing />
      </main>
    </ExperienceContext.Provider>
  );
}
