"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".manifesto-word", { y: 65, opacity: 0, stagger: 0.12, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 65%" } });
      gsap.to(".manifesto-sphere", { rotate: 180, scale: 1.25, scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 1.3 } });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section className="manifesto section-light" id="manifesto" ref={ref}>
      <div className="section-meta dark-meta"><span>05 — THE MANIFESTO</span><span>IDENTITY IS NOT FIXED</span></div>
      <div className="manifesto-sphere"><div /><div /><div /></div>
      <div className="manifesto-content">
        <p className="eyebrow dark-eyebrow">A THOUGHT FROM THE VOID</p>
        <h2><span className="manifesto-word">IDENTITY</span><span className="manifesto-word italic">IS NOT</span><span className="manifesto-word">FIXED<span>.</span></span></h2>
        <p className="manifesto-note">The next version of yourself is waiting to be imagined.</p>
      </div>
      <div className="section-foot dark-foot"><span>THERE IS NO FINAL FORM.</span><span>VOID — AFTERFORM 001</span></div>
    </section>
  );
}
