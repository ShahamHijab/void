"use client";

import { useRef, useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const looks = [
  { no: "LOOK 001", title: "A NEW ANATOMY", desc: "Structure without restriction.", image: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=85" },
  { no: "LOOK 002", title: "THE OTHER SELF", desc: "A silhouette in transition.", image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=85" },
  { no: "LOOK 003", title: "FORMLESS FUTURE", desc: "Designed beyond expectation.", image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=85" }
];

export function Runway() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(max-width: 760px)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      if (!track.current) return;
      const distance = () => Math.max(0, track.current!.scrollWidth - window.innerWidth);
      gsap.to(track.current, { x: () => -distance(), ease: "none", scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true } });
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <section className="runway section-dark" id="runway" ref={section}>
      <div className="runway-heading"><div><p className="eyebrow">04 — THE DIGITAL RUNWAY</p><h2>WALK INTO<br /><em>THE UNKNOWN.</em></h2></div><span>AFTERFORM / PRESENTATION 001</span></div>
      <div className="runway-track" ref={track}>
        {looks.map((look) => (
          <article className="runway-look" key={look.no}>
            <div className="runway-image" style={{ backgroundImage: `linear-gradient(180deg, transparent 50%, rgba(0,0,0,.35)), url("${look.image}")` }}>
              <span>{look.no}</span><div className="runway-image-mark">V.</div>
            </div>
            <div className="runway-look-caption"><h3>{look.title}</h3><p>{look.desc}</p></div>
          </article>
        ))}
        <div className="runway-last"><span>THE FUTURE IS<br /><em>UNWRITTEN.</em></span><span>VOID / 2026</span></div>
      </div>
      <div className="runway-mobile-note">SWIPE THROUGH THE PRESENTATION ↗</div>
    </section>
  );
}
