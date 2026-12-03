"use client";

import { LOOKS, PRESETS } from "@/lib/presets";
import { vars } from "@/lib/css";
import { useExperience } from "../ExperienceContext";
import { StaticFigure } from "../ui/StaticFigure";

export function Collection() {
  const { setLabPreset } = useExperience();
  return (
    <section className="collection" id="collection" aria-labelledby="collection-title">
      <div className="section-head">
        <p className="eyebrow reveal">01 / THE FIRST EXPRESSION</p>
        <h2 id="collection-title" className="display reveal">
          AFTER<em>FORM</em><sup>®</sup>
        </h2>
        <p className="lede reveal">Three propositions, three states of matter. Each look is cast in a single material — choose one and wear it in the lab.</p>
      </div>

      <ul className="look-grid">
        {LOOKS.map((look, i) => {
          const p = PRESETS[look.preset];
          return (
            <li key={look.id} className="look-card reveal" style={vars({ "--d": `${i * 90}ms` })}>
              <article aria-labelledby={`${look.id}-t`}>
                <div className="look-art" style={vars({ "--glow": p.stops[1] })}>
                  <span className="look-n" aria-hidden="true">{look.n}</span>
                  <StaticFigure preset={look.preset} className="look-fig" />
                </div>
                <div className="look-info">
                  <p className="look-type">{look.type} · {p.name}</p>
                  <h3 id={`${look.id}-t`}>{look.title}</h3>
                  <p className="look-body">{look.body}</p>
                  <a className="btn" href="#lab" onClick={() => setLabPreset(look.preset)}>
                    Wear {p.name.toLowerCase()} in the lab <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
