"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from "react";
import styles from "./interactive-word.module.css";

type Props = {
  kind: "research" | "design" | "code" | "interaction";
  label: string;
  ariaLabel?: string;
  children: ReactNode;
  reduced: boolean;
};
const returnSpring = { type: "spring" as const, stiffness: 380, damping: 22, mass: .5 };

/** Effects stay inside the word's reserved footprint; no overlays or playback callbacks. */
export function InteractiveWord({ kind, label, ariaLabel, children, reduced }: Props) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [focused, setFocused] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const active = hovered || pinned || focused;
  if (kind === "interaction") return <ElasticWord label={label} ariaLabel={ariaLabel} reduceMotion={reduced}>{children}</ElasticWord>;
  const code = label === "interfaces" ? "Interface" : label;
  return <button type="button" className={styles.word} data-word-kind={kind} data-word-active={active} data-instant={reduced || keyboard}
    aria-label={ariaLabel ?? label} aria-pressed={pinned}
    aria-description={kind === "research" ? "A person gives input; the interface responds with feedback." : undefined}
    onPointerEnter={event => { if (event.pointerType === "mouse") { setKeyboard(false); setHovered(true); } }}
    onPointerLeave={() => setHovered(false)}
    onPointerDown={() => { setKeyboard(false); setFocused(false); }}
    onFocus={event => { if (event.currentTarget.matches(":focus-visible")) { setKeyboard(true); setFocused(true); } }}
    onBlur={() => { setFocused(false); setPinned(false); }}
    onClick={() => setPinned(value => !value)}
    onKeyDown={event => { setKeyboard(true); if (event.key === "Escape") { event.preventDefault(); setPinned(false); setFocused(false); setHovered(false); } }}>
    <span className={styles.source}>{children}</span>
    {kind === "code" && <code className={styles.code} aria-hidden="true">{label === "frontend development" ? <span className={styles.typing}><span className={styles.codeLine}><span className={styles.syntax}>{"() "}</span><span className={styles.operator}>{"=> "}</span><span className={styles.function}>render</span><span className={styles.syntax}>(</span>ui<span className={styles.syntax}>)</span></span><span className={styles.caret} /></span> : <><span>&lt;</span>{code}<span> /&gt;</span></>}</code>}
    {kind === "design" && <span className={styles.selection} aria-hidden="true"><i /><i /><i /><i /><span className={styles.cursorTrack}><svg className={styles.cursor} width="12" height="16" viewBox="0 0 12 16"><path d="M1 1v12l3-3 2 5 2-1-2-5h5Z" /></svg></span></span>}
    {kind === "research" && <svg className={styles.exchange} viewBox="0 0 100 30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="15" cy="8" r="4" />
      <path d="M7 25v-4a8 8 0 0 1 16 0v4" />
      <path className={styles.input} d="M34 10h22m-4-4 4 4-4 4" />
      <path className={styles.feedback} d="M56 22H34m4-4-4 4 4 4" />
      <rect x="67" y="5" width="27" height="19" rx="3" />
      <path d="M80.5 24v4m-6 0h12" />
      <path className={styles.confirmation} d="m75 14 4 4 7-8" />
    </svg>}
  </button>;
}

function ElasticWord({ label, ariaLabel, children, reduceMotion }: { label: string; ariaLabel?: string; children: ReactNode; reduceMotion: boolean }) {
  const slot = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; startX: number; startY: number; left: number; right: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const tetherOpacity = useTransform(() => Math.min(0.75, Math.hypot(x.get(), y.get()) / 14));
  const reset = (immediate = false) => {
    if (immediate || reduceMotion) { x.stop(); y.stop(); x.set(0); y.set(0); }
    else { animate(x, 0, { ...returnSpring, velocity: Math.sign(x.getVelocity()) === Math.sign(x.get()) ? 0 : Math.max(-500, Math.min(500, x.getVelocity())) }); animate(y, 0, { ...returnSpring, velocity: Math.sign(y.getVelocity()) === Math.sign(y.get()) ? 0 : Math.max(-500, Math.min(500, y.getVelocity())) }); }
  };

  useEffect(() => {
    if (reduceMotion) {
      if (drag.current) { drag.current = null; suppressClick.current = true; }
      x.stop(); y.stop(); x.set(0); y.set(0);
    }
    return () => { x.stop(); y.stop(); };
  }, [reduceMotion, x, y]);

  const release = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.pointer !== event.pointerId) return;
    suppressClick.current = drag.current.moved;
    drag.current = null;
    reset();
  };
  const unresist = (value: number, limit: number) => Math.sign(value) * (Math.abs(value) <= limit ? Math.abs(value) : limit + (Math.abs(value) - limit) / 0.2);
  const resist = (value: number, limit: number) => Math.sign(value) * (Math.abs(value) <= limit ? Math.abs(value) : limit + (Math.abs(value) - limit) * 0.2);

  return <span className={styles.elasticSlot} ref={slot}>
    <span className={styles.reserved} aria-hidden="true">{label}</span>
    <svg className={styles.tether} width="1" height="1" aria-hidden="true"><motion.line x1="0" y1="0" x2={x} y2={y} style={{ opacity: tetherOpacity }} /></svg>
    <motion.button type="button" className={`${styles.phrase} ${styles.elastic}`} style={{ x, y }} aria-description="Drag to explore. Or use arrow keys to pull; Home or Escape to reset." aria-label={ariaLabel ?? label} data-word-kind="interaction"
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        const rect = slot.current!.getBoundingClientRect();
        x.stop(); y.stop(); suppressClick.current = false;
        drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, startX: unresist(x.get(), 40), startY: unresist(y.get(), 24), left: rect.left - 8, right: window.innerWidth - rect.right - 8, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const current = drag.current;
        if (!current || current.pointer !== event.pointerId) return;
        const dx = event.clientX - current.x, dy = event.clientY - current.y;
        if (Math.hypot(dx, dy) > 3) current.moved = true;
        x.set(Math.max(-current.left, Math.min(current.right, resist(current.startX + dx, 40))));
        y.set(Math.max(-40, Math.min(40, resist(current.startY + dy, 24))));
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onClick={event => {
        if (suppressClick.current) { suppressClick.current = false; return; }
        if (event.detail === 0 || reduceMotion) return;
        x.set(16); y.set(-8); reset();
      }}
      onKeyDown={event => {
        const keys: Record<string, [number, number]> = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
        if (event.key === "Home" || event.key === "Escape") { event.preventDefault(); reset(true); }
        if (keys[event.key]) {
          event.preventDefault(); x.stop(); y.stop();
          const rect = slot.current!.getBoundingClientRect();
          x.set(Math.max(-Math.min(40, rect.left - 8), Math.min(Math.min(40, window.innerWidth - rect.right - 8), x.get() + keys[event.key][0])));
          y.set(Math.max(-24, Math.min(24, y.get() + keys[event.key][1])));
        }
      }}
      onBlur={() => reset(true)}>
      {children}<span className={styles.grip} aria-hidden="true">⠿</span>
    </motion.button>
  </span>;
}
