"use client";

import { useRef, useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";

const pieces = [
  { id: "01", name: "THE ARCHIVE", type: "SCULPTURAL OUTERWEAR", image: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1100&q=85", tone: "warm" },
  { id: "02", name: "SECOND SKIN", type: "EXPERIMENTAL COUTURE", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1100&q=85", tone: "cool" },
  { id: "03", name: "NEW ANATOMY", type: "FUTURE ESSENTIALS", image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1100&q=85", tone: "pale" }
];

export function Collection() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(max-width: 760px)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const el = track.current;
      if (!el) return;
      const distance = () => Math.max(0, el.scrollWidth - window.innerWidth + 100);
      gsap.to(el, { x: () => -distance(), ease: "none", scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true } });
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <section className="collection section-light" id="collection" ref={section}>
      <div className="collection-heading">
        <div><p className="eyebrow dark-eyebrow">02 — THE FIRST EXPRESSION</p><h2>AFTER<span>FORM.</span></h2></div>
        <p>A collection beyond convention.<br />Three studies in a new language of dress.</p>
      </div>
      <div className="collection-track" ref={track}>
        {pieces.map((piece) => (
          <article className={`collection-card ${piece.tone}`} key={piece.id}>
            <div className="collection-image" style={{ backgroundImage: `linear-gradient(180deg, transparent 50%, rgba(0,0,0,.45)), url("${piece.image}")` }}>
              <span className="card-number">{piece.id} / 03</span>
              <a href="#final" className="card-open" aria-label={`Explore ${piece.name}`}><ArrowUpRight size={21} /></a>
            </div>
            <div className="card-caption"><div><h3>{piece.name}</h3><p>{piece.type}</p></div><span>VOID — 001</span></div>
          </article>
        ))}
        <div className="collection-end"><span>THE COLLECTION IS ONLY THE BEGINNING.</span><span>001 — 003</span></div>
      </div>
      <div className="collection-mobile-note">SWIPE TO EXPLORE THE COLLECTION ↗</div>
    </section>
  );
}
