"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";

const links = [
  ["Collection", "#collection"],
  ["Material Lab", "#material-lab"],
  ["Runway", "#runway"],
  ["Manifesto", "#manifesto"]
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  useSmoothScroll();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <a className="wordmark" href="#top" aria-label="VOID home">VOID<span>®</span></a>
        <div className="header-center">DIGITAL FASHION HOUSE <i /> EST. 2026</div>
        <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
          MENU <Menu size={17} strokeWidth={1.5} />
        </button>
      </header>

      {children}

      <AnimatePresence>
        {menuOpen && (
          <motion.nav className="menu-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} aria-label="Main navigation">
            <div className="menu-top">
              <span className="wordmark">VOID<span>®</span></span>
              <button className="menu-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><span>CLOSE</span><X size={20} /></button>
            </div>
            <div className="menu-links">
              {links.map(([label, href], index) => (
                <motion.a key={label} href={href} onClick={() => setMenuOpen(false)} initial={{ y: 35, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08 * index, duration: 0.55 }}>
                  <span className="menu-index">0{index + 1}</span>{label}<ArrowUpRight className="menu-arrow" />
                </motion.a>
              ))}
            </div>
            <div className="menu-bottom"><span>BEYOND THE BOUNDARIES OF FORM.</span><span>© VOID 2026</span></div>
          </motion.nav>
        )}
      </AnimatePresence>
      <div className="cursor-dot" aria-hidden="true" />
    </>
  );
}
