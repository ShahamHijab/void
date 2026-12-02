"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function Philosophy() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".philosophy-line", { y: 70, opacity: 0, stagger: 0.14, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 70%" } });
      gsap.to(".philosophy-orb", { rotate: 100, scale: 1.18, scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 1 } });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section className="philosophy section-dark" id="philosophy" ref={ref}>
      <div className="section-meta"><span>01 — OUR PHILOSOPHY</span><span>FORM IS A LANGUAGE</span></div>
      <div className="philosophy-content">
        <div className="philosophy-orb" aria-hidden="true"><div /><div /><div /></div>
        <p className="eyebrow">A DIFFERENT PERSPECTIVE</p>
        <h2><span className="philosophy-line">WE DON&apos;T FOLLOW</span><span className="philosophy-line">SILHOUETTES.</span><span className="philosophy-line muted">WE CREATE THEM.</span></h2>
        <p className="philosophy-description">A study of the space between the human and the imagined. An exploration of material, movement and the identities we have yet to become.</p>
      </div>
      <div className="section-foot"><span>VOID / MANIFESTO 001</span><span>SCROLL TO QUESTION EVERYTHING ↓</span></div>
    </section>
  );
}
