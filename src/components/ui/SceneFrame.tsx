"use client";

import { Component, useRef } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { useInView } from "@/lib/hooks";
import { useExperience } from "../ExperienceContext";

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: Error, info: ErrorInfo) { console.warn("[VOID] 3D scene failed, showing static fallback.", err, info.componentStack); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * Hosts a <Canvas>. Mounts it lazily the first time it nears the viewport, pauses rendering when it
 * leaves, and swaps to a static, accessible alternative if WebGL is unavailable, switched off or crashes.
 */
export function SceneFrame({
  className, label, fallback, children, always = false,
}: {
  className?: string;
  label: string;
  fallback: ReactNode;
  /** receives `active` – whether the frame is currently on screen */
  children: (active: boolean) => ReactNode;
  /** keep rendering even when off-screen (used by the pinned runway) */
  always?: boolean;
}) {
  const { plain } = useExperience();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, "200px");
  const mounted = useRef(false);
  if (inView) mounted.current = true;

  return (
    <div ref={ref} className={`scene ${className ?? ""}`} role="img" aria-label={label}>
      <div className="scene-fallback">{fallback}</div>
      {!plain && mounted.current ? (
        <div className="scene-canvas">
          <Boundary fallback={null}>{children(always || inView)}</Boundary>
        </div>
      ) : null}
    </div>
  );
}
