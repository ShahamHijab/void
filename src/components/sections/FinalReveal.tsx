"use client";

import { ArrowUpRight, Instagram, ArrowUp } from "lucide-react";

export function FinalReveal() {
  return (
    <footer className="final-reveal section-dark" id="final">
      <div className="final-glow" />
      <div className="section-meta"><span>06 — THE NEXT CHAPTER</span><span>END / BEGINNING</span></div>
      <div className="final-content">
        <p className="eyebrow">THE WORLD IS STILL TAKING SHAPE</p>
        <h2>ENTER THE<br /><em>VOID.</em></h2>
        <a href="#collection" className="final-cta">EXPLORE THE COLLECTION <ArrowUpRight size={18} /></a>
      </div>
      <div className="footer-bottom">
        <a className="footer-wordmark" href="#top">VOID<span>®</span></a>
        <div className="footer-links"><a href="#collection">COLLECTION</a><a href="#manifesto">ABOUT</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer">INSTAGRAM <Instagram size={12} /></a></div>
        <a href="#top" className="back-top">BACK TO TOP <ArrowUp size={13} /></a>
      </div>
      <div className="copyright"><span>© 2026 VOID DIGITAL FASHION HOUSE</span><span>BEYOND THE BOUNDARIES OF FORM.</span><span>DESIGNED IN THE UNKNOWN.</span></div>
    </footer>
  );
}
