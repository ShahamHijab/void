"use client";

import { useEffect, useMemo, useRef } from "react";

const TEXT =
  "Fashion has always dressed the body. We are interested in what happens when the garment stops pretending to be *fabric* and starts behaving like *matter* — liquid, weightless, reflective and permanently *unfinished.*";

export function Manifesto() {
  const words = useMemo(
    () => TEXT.split(" ").map((w) => ({ t: w.replace(/\*/g, ""), em: w.includes("*") })),
    [],
  );
  const wrap = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.82 - r.top) / (r.height + vh * 0.3)));
      const lit = Math.floor(p * words.length * 1.1);
      el.querySelectorAll<HTMLElement>(".mf-word").forEach((w, i) => w.classList.toggle("is-lit", i < lit));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [words.length]);

  return (
    <section className="manifesto" id="manifesto" aria-labelledby="manifesto-title">
      <div className="section-kicker"><span>00 / MANIFESTO</span><span>THE SURFACE IS THE SUBJECT</span></div>
      <h2 id="manifesto-title" className="sr-only">Manifesto</h2>
      <p ref={wrap} className="manifesto-text">
        {words.map((w, i) => (
          <span key={i} className={`mf-word ${w.em ? "mf-em" : ""}`}>{w.t} </span>
        ))}
      </p>
      <dl className="manifesto-stats reveal">
        <div><dt>Material states</dt><dd>05</dd></div>
        <div><dt>Looks in the show</dt><dd>03</dd></div>
        <div><dt>Seams</dt><dd>00</dd></div>
      </dl>
    </section>
  );
}
