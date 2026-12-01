"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { SITE_COPY } from "@/lib/site-copy";
import styles from "./not-found-page-content.module.css";

interface InnerGlyph {
  char: string;
  /** Target optical offset in em relative to font's native kerning position */
  targetEm: number;
  /** Starting scrambled offset in em */
  startEm: number;
}

interface KernRound {
  id: string;
  first: string;
  inner: readonly InnerGlyph[];
  last: string;
}

const KERN_ROUNDS: readonly KernRound[] = [
  {
    id: "404",
    first: "4",
    inner: [{ char: "0", targetEm: -0.022, startEm: 0.145 }],
    last: "4",
  },
  {
    id: "WAVE",
    first: "W",
    inner: [
      { char: "A", targetEm: 0, startEm: -0.085 },
      { char: "V", targetEm: 0, startEm: 0.115 },
    ],
    last: "E",
  },
  {
    id: "TYPE",
    first: "T",
    inner: [
      { char: "Y", targetEm: 0, startEm: -0.08 },
      { char: "P", targetEm: 0, startEm: 0.11 },
    ],
    last: "E",
  },
];

const FALLBACK_FONT_PX = 160;
const INTRO_DELAY_MS = 600;
const INTRO_SPRING = { type: "spring" as const, duration: 0.65, bounce: 0.18 };
const RESET_SPRING = { type: "spring" as const, duration: 0.5, bounce: 0.2 };

const motionQuery = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (listener: () => void) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const getReducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(motionQuery).matches
    : false;
const serverReducedMotion = () => false;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

interface DraggableGlyphProps {
  roundId: string;
  char: string;
  targetPx: number;
  programmaticPx: number;
  programmaticSeq: number;
  programmaticSpring: typeof INTRO_SPRING | typeof RESET_SPRING | null;
  limitPx: number;
  checked: boolean;
  ready: boolean;
  showCue: boolean;
  reducedMotion: boolean;
  onStartInteraction: () => void;
  onOffsetChange: (nextPx: number) => void;
  onCheck: () => void;
}

function DraggableGlyph({
  roundId,
  char,
  targetPx,
  programmaticPx,
  programmaticSeq,
  programmaticSpring,
  limitPx,
  checked,
  ready,
  showCue,
  reducedMotion,
  onStartInteraction,
  onOffsetChange,
  onCheck,
}: DraggableGlyphProps) {
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startOffset: number;
  } | null>(null);

  const x = useMotionValue(programmaticPx);
  const transform = useTransform(
    () => `translate3d(${x.get().toFixed(2)}px, 0, 0)`,
  );

  // Sync programmatic transitions (post-render intro slip, reset, round change).
  useEffect(() => {
    if (programmaticSeq === 0) {
      x.stop();
      x.set(programmaticPx);
      return;
    }
    if (reducedMotion || !programmaticSpring) {
      x.stop();
      x.set(programmaticPx);
    } else {
      animate(x, programmaticPx, programmaticSpring);
    }
  }, [programmaticPx, programmaticSeq, programmaticSpring, reducedMotion, x]);

  useEffect(() => () => x.stop(), [x]);

  const applyOffset = (rawPx: number) => {
    const clamped = Math.round(clamp(rawPx, -limitPx, limitPx));
    x.stop();
    x.set(clamped);
    onOffsetChange(clamped);
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (checked || dragRef.current || event.button !== 0 || !event.isPrimary) {
      return;
    }
    onStartInteraction();
    x.stop();
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startOffset: x.get(),
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // ignore synthetic pointers
    }
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    applyOffset(current.startOffset + (event.clientX - current.startClientX));
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (checked) return;
    const step = event.shiftKey ? 1 : 4;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      onStartInteraction();
      applyOffset(x.get() - step);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      onStartInteraction();
      applyOffset(x.get() + step);
    } else if (event.key === "Enter") {
      event.preventDefault();
      onStartInteraction();
      onCheck();
    }
  };

  return (
    <span className={styles.kernMiddleSlot}>
      <span
        className={styles.kernIdealLine}
        data-visible={checked}
        style={{ transform: `translate3d(${targetPx}px, 0, 0)` }}
        aria-hidden="true"
      />
      {checked ? (
        <span
          className={styles.kernGhost}
          style={{ transform: `translate3d(${targetPx}px, 0, 0)` }}
          aria-hidden="true"
        >
          {char}
        </span>
      ) : null}

      <motion.button
        type="button"
        className={styles.kernDraggable}
        style={{ transform }}
        data-dragging={dragging}
        data-locked={checked}
        data-intro-ready={ready}
        aria-label={`Kern the letter ${char} in ${roundId}. Drag left or right, or use Left and Right arrow keys.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        {char}
        <span
          className={styles.dragCue}
          data-visible={showCue}
          aria-hidden="true"
        >
          ← →
        </span>
      </motion.button>
    </span>
  );
}

export function NotFoundPageContent() {
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    getReducedMotion,
    serverReducedMotion,
  );

  const [roundIndex, setRoundIndex] = useState(0);
  const round = KERN_ROUNDS[roundIndex];

  const [introDone, setIntroDone] = useState(false);
  const [fontPx, setFontPx] = useState(FALLBACK_FONT_PX);
  const [offsetsPx, setOffsetsPx] = useState<number[]>([0]);
  const [programmaticTargets, setProgrammaticTargets] = useState<number[]>([0]);
  const [programmaticSeq, setProgrammaticSeq] = useState(0);
  const [programmaticSpring, setProgrammaticSpring] = useState<
    typeof INTRO_SPRING | typeof RESET_SPRING | null
  >(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [checked, setChecked] = useState(false);

  const wordRef = useRef<HTMLDivElement>(null);
  const introTimerRef = useRef<number | null>(null);

  const measureFontPx = () => {
    const el = wordRef.current;
    if (!el || typeof window === "undefined") return FALLBACK_FONT_PX;
    const parsed = Number.parseFloat(window.getComputedStyle(el).fontSize);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : FALLBACK_FONT_PX;
  };

  // Post-render intro on round 0 (404): renders cleanly centered, then 0 slips off-balance.
  useEffect(() => {
    const measured = measureFontPx();
    const initialTargets = KERN_ROUNDS[0].inner.map((g) =>
      Math.round(g.startEm * measured),
    );

    if (reducedMotion) {
      const frame = requestAnimationFrame(() => {
        setFontPx(measured);
        setOffsetsPx(initialTargets);
        setProgrammaticTargets(initialTargets);
        setProgrammaticSpring(null);
        setProgrammaticSeq((s) => s + 1);
        setIntroDone(true);
      });
      return () => cancelAnimationFrame(frame);
    }

    introTimerRef.current = window.setTimeout(() => {
      const currentFont = measureFontPx();
      const targets = KERN_ROUNDS[0].inner.map((g) =>
        Math.round(g.startEm * currentFont),
      );
      setFontPx(currentFont);
      setOffsetsPx(targets);
      setProgrammaticTargets(targets);
      setProgrammaticSpring(INTRO_SPRING);
      setProgrammaticSeq((s) => s + 1);
      setIntroDone(true);
      introTimerRef.current = null;
    }, INTRO_DELAY_MS);

    return () => {
      if (introTimerRef.current !== null) {
        window.clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }
    };
  }, [reducedMotion]);

  const cancelIntro = () => {
    if (introTimerRef.current !== null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    if (!introDone) setIntroDone(true);
  };

  const loadRound = (nextIndex: number) => {
    cancelIntro();
    const next = KERN_ROUNDS[nextIndex];
    setRoundIndex(nextIndex);
    setChecked(false);
    setHasInteracted(false);

    // Measure after layout updates in case the new word has a different clamp font-size.
    requestAnimationFrame(() => {
      const currentFont = measureFontPx();
      const nextStarts = next.inner.map((g) =>
        Math.round(g.startEm * currentFont),
      );
      setFontPx(currentFont);
      setOffsetsPx(nextStarts);
      setProgrammaticTargets(nextStarts);
      setProgrammaticSpring(nextIndex === roundIndex ? RESET_SPRING : null);
      setProgrammaticSeq((s) => s + 1);
    });
  };

  const handleStartInteraction = () => {
    cancelIntro();
    setHasInteracted(true);
  };

  const handleGlyphOffset = (glyphIndex: number, nextPx: number) => {
    setFontPx(measureFontPx());
    setOffsetsPx((prev) => {
      const next = [...prev];
      next[glyphIndex] = nextPx;
      return next;
    });
    setHasInteracted(true);
  };

  const targetPxs = round.inner.map((g) => Math.round(g.targetEm * fontPx));
  const errors = round.inner.map((_, idx) =>
    Math.abs((offsetsPx[idx] ?? 0) - targetPxs[idx]),
  );
  const avgErrorPx = Math.round(
    errors.reduce((sum, e) => sum + e, 0) / Math.max(errors.length, 1),
  );
  const meanNormalized =
    errors.reduce((sum, e) => sum + e / Math.max(fontPx * 0.2, 1), 0) /
    Math.max(errors.length, 1);
  const accuracy = clamp(Math.round((1 - meanNormalized) * 100), 0, 100);
  const verdict =
    avgErrorPx <= 2
      ? "Typographer’s eye."
      : avgErrorPx <= 6
        ? "Clean optical balance."
        : "Still a little off-balance.";

  const ready = reducedMotion || introDone;
  const showGameBar = hasInteracted || checked;
  const limitPx = Math.round(fontPx * 0.26);
  const wordLength = round.inner.length + 2;

  return (
    <main className={`${styles.page} page`}>
      <section
        className={`${styles.stage} layout-frame`}
        aria-labelledby="not-found-title"
      >
        <div className={styles.content}>
          <div className={styles.kernStage}>
            <div className={styles.kernWordWrap}>
              <div
                ref={wordRef}
                className={styles.kernWord}
                data-length={wordLength}
              >
                <span className={styles.kernFixed} aria-hidden="true">
                  {round.first}
                </span>

                {round.inner.map((glyph, index) => (
                  <DraggableGlyph
                    key={`${round.id}-${index}`}
                    roundId={round.id}
                    char={glyph.char}
                    targetPx={targetPxs[index]}
                    programmaticPx={programmaticTargets[index] ?? 0}
                    programmaticSeq={programmaticSeq}
                    programmaticSpring={programmaticSpring}
                    limitPx={limitPx}
                    checked={checked}
                    ready={ready}
                    showCue={ready && !hasInteracted && !checked && index === 0}
                    reducedMotion={reducedMotion}
                    onStartInteraction={handleStartInteraction}
                    onOffsetChange={(nextPx) =>
                      handleGlyphOffset(index, nextPx)
                    }
                    onCheck={() => {
                      cancelIntro();
                      setChecked(true);
                    }}
                  />
                ))}

                <span className={styles.kernFixed} aria-hidden="true">
                  {round.last}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.copy}>
            <h1 id="not-found-title" className={styles.title}>
              {SITE_COPY.notFound.title}
            </h1>
            <p className={styles.subtitle}>{SITE_COPY.notFound.subtitle}</p>
          </div>

          <div
            className={styles.gameBar}
            data-visible={showGameBar}
            aria-hidden={!showGameBar}
          >
            <div className={styles.gameActions}>
              {!checked ? (
                <>
                  <button
                    type="button"
                    className={styles.actionPrimary}
                    tabIndex={showGameBar ? 0 : -1}
                    onClick={() => {
                      cancelIntro();
                      setChecked(true);
                    }}
                  >
                    <span className={styles.actionPrimaryInner}>
                      Check kerning
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.actionMuted}
                    tabIndex={showGameBar ? 0 : -1}
                    onClick={() => loadRound(roundIndex)}
                  >
                    <span className={styles.actionMutedInner}>Reset</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={styles.actionPrimary}
                    tabIndex={showGameBar ? 0 : -1}
                    onClick={() =>
                      loadRound((roundIndex + 1) % KERN_ROUNDS.length)
                    }
                  >
                    <span className={styles.actionPrimaryInner}>
                      {roundIndex === KERN_ROUNDS.length - 1
                        ? "Play again"
                        : "Next word →"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.actionMuted}
                    tabIndex={showGameBar ? 0 : -1}
                    onClick={() => loadRound(roundIndex)}
                  >
                    <span className={styles.actionMutedInner}>Retry</span>
                  </button>
                </>
              )}
            </div>

            <p className={styles.resultLine} role="status">
              {checked ? (
                <>
                  <span className={styles.resultScore}>{accuracy}%</span>
                  {" · "}
                  {verdict}{" "}
                  {round.inner.length > 1
                    ? `(${avgErrorPx}px avg off)`
                    : `(${avgErrorPx}px off)`}
                </>
              ) : null}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
