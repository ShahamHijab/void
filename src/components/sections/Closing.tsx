"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { NAV } from "../Header";

export function Closing() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "ok">("idle");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
    setState(valid ? "ok" : "error");
  };

  const msg =
    state === "ok"
      ? "You're on the list. (Demo form: nothing has been sent or stored.)"
      : state === "error"
        ? "Please enter a valid email address, like name@example.com."
        : "";

  return (
    <section className="closing" id="invitation" aria-labelledby="closing-title">
      <div className="closing-aura" aria-hidden="true" />
      <p className="eyebrow reveal">04 / INVITATION</p>
      <h2 id="closing-title" className="closing-title reveal">
        ENTER<br /><em>THE VOID.</em>
      </h2>

      <form className="invite reveal" onSubmit={submit} noValidate>
        <label htmlFor="invite-email">Email address</label>
        <div className="invite-row">
          <input
            id="invite-email" type="email" name="email" autoComplete="email" inputMode="email"
            placeholder="you@yourself.com" value={email}
            onChange={(e) => { setEmail(e.target.value); if (state !== "idle") setState("idle"); }}
            aria-invalid={state === "error"} aria-describedby="invite-msg"
          />
          <button className="btn btn--solid" type="submit">Request an invitation</button>
        </div>
        <p id="invite-msg" className={`invite-msg invite-msg--${state}`} role="status" aria-live="polite">{msg}</p>
      </form>

      <footer className="footer">
        <div className="footer-main">
          <span className="brand">V<span>O</span>ID<sup>®</sup></span>
          <nav aria-label="Footer">
            <ul>
              {NAV.map((n) => <li key={n.n}><a href={n.href}>{n.label}</a></li>)}
            </ul>
          </nav>
          <a className="btn" href="#top">Back to top ↑</a>
        </div>
        <div className="footer-legal">
          <span>© VOID 2026 — A CONCEPT FASHION HOUSE</span>
          <span>ALL FORMS ARE PROCEDURAL. NO MODELS WERE HARMED. · BUILD 3.4</span>
        </div>
      </footer>
    </section>
  );
}
