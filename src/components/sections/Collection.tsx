"use client";

import { LOOKS } from "@/lib/presets";
import { vars } from "@/lib/css";
import { useExperience } from "../ExperienceContext";

export function Collection() {
  const { setLab } = useExperience();
  return (
    <section className="collection" id="collection" aria-labelledby="collection-title">
      <div className="section-head">
        <p className="eyebrow reveal">01 / THE COLLECTION</p>
        <h2 id="collection-title" className="display reveal">
          THREE<br /><em>LOOKS.</em>
        </h2>
        <p className="lede reveal">
          Three designs, drawn by hand and rebuilt here in 3D. Open any look in the lab to wear it as designed — or melt it into chrome, glass or gold.
        </p>
      </div>

      <ul className="look-grid">
        {LOOKS.map((look, i) => (
          <li key={look.id} className="look-card reveal" style={vars({ "--d": `${i * 90}ms` })}>
            <article aria-labelledby={`${look.id}-t`}>
              <div className="look-art">
                <span className="look-n" aria-hidden="true">{look.n}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="look-img" src={look.sketch} alt={look.sketchAlt} width={800} height={1066} loading="lazy" decoding="async" />
              </div>
              <div className="look-info">
                <p className="look-type">{look.type}</p>
                <h3 id={`${look.id}-t`}>{look.title}</h3>
                <p className="look-body">{look.body}</p>
                <a className="btn" href="#lab" onClick={() => setLab(look.outfit, "fabric")}>
                  See it in 3D <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
