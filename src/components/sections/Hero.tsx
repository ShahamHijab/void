"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";

const HeroCanvas = dynamic(() => import("@/components/experience/HeroCanvas").then((m) => m.HeroCanvas), { ssr: false });

export function Hero() {
  return (
    <section className="hero section-dark" id="top">
      <div className="hero-grain" />
      <div className="hero-orbit" />
      <HeroCanvas />
      <div className="hero-copy">
        <motion.p className="eyebrow" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>COLLECTION 001 — AFTERFORM</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 45 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}>
          BEYOND THE<br /><em>BOUNDARIES</em><br />OF FORM<span>.</span>
        </motion.h1>
        <motion.div className="hero-bottom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.35 }}>
          <p>We create for identities<br />not yet imagined.</p>
          <a href="#collection" className="round-link" aria-label="Explore collection"><ArrowUpRight size={20} /></a>
          <span className="hero-index">01 / 07</span>
        </motion.div>
      </div>
      <a className="scroll-cue" href="#philosophy"><ArrowDown size={14} /> SCROLL TO EXPLORE</a>
      <div className="hero-side-note">AN EXPERIMENT IN FORM, MATTER & IDENTITY</div>
    </section>
  );
}
