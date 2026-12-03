"use client";

import { useEffect, useRef, useState } from "react";
import { vars } from "@/lib/css";
import { useExperience } from "./ExperienceContext";

export const NAV = [
  { n: "01", label: "The Collection", href: "#collection" },
  { n: "02", label: "Material Lab", href: "#lab" },
  { n: "03", label: "The Runway", href: "#runway" },
  { n: "04", label: "Invitation", href: "#invitation" },
];

export function Header({ onMenu }: { onMenu: (open: boolean) => void }) {
  const { userPlain, setUserPlain, plain } = useExperience();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    onMenu(open);
    document.body.classList.toggle("nav-open", open);
    if (open) closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) { setOpen(false); trigger.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.classList.remove("nav-open"); };
  }, [open, onMenu]);

  return (
    <>
      <header className={`topbar ${solid ? "topbar--solid" : ""}`}>
        <a className="brand" href="#top" aria-label="VOID — back to top">
          V<span>O</span>ID<sup>®</sup>
        </a>
        <p className="topbar-status" aria-hidden="true"><i /> HOUSE OF EXPERIMENTAL FORM — MMXXVI</p>
        <div className="topbar-actions">
          <button
            type="button"
            className="chip"
            aria-pressed={userPlain}
            onClick={() => setUserPlain(!userPlain)}
            title="Switch to a still, text-first version with no 3D or motion"
          >
            <span className="chip-dot" aria-hidden="true" />
            <span className="chip-long">Accessible mode: {userPlain ? "on" : "off"}</span>
            <span className="chip-short" aria-hidden="true">A11Y</span>
          </button>
          <button ref={trigger} type="button" className="chip chip--solid" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(true)}>
            Index
            <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true"><path d="M0 1h16M0 9h16" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
        </div>
      </header>

      <div id="menu" className="menu" data-open={open} role="dialog" aria-modal="true" aria-label="Site index" inert={!open}>
        <div className="menu-top">
          <span className="brand" aria-hidden="true">V<span>O</span>ID<sup>®</sup></span>
          <button ref={closeBtn} type="button" className="chip chip--solid" onClick={() => { setOpen(false); trigger.current?.focus(); }}>
            Close
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
        </div>
        <nav aria-label="Primary">
          <ol className="menu-links">
            {NAV.map((item, i) => (
              <li key={item.n} style={vars({ "--i": i })}>
                <a href={item.href} onClick={() => setOpen(false)}>
                  <small>{item.n}</small>
                  <span>{item.label}</span>
                  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M6 18L18 6M8 6h10v10" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="menu-bottom">
          <span>BEYOND THE BOUNDARIES OF FORM.</span>
          <span>{plain ? "ACCESSIBLE VIEW" : "© VOID 2026"}</span>
        </div>
      </div>
    </>
  );
}
