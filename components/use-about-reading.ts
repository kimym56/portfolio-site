"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** One elapsed-time clock. Rendering, image waits, and explicit pauses share its gate. */
export function useAboutReading(count: number, allowed: boolean, reduced: boolean, collect: (beat: number, overdue: boolean) => void, settle: () => void) {
  const [beat, setBeat] = useState(0);
  const [revision, setRevision] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [complete, setComplete] = useState(false);
  const elapsed = useRef(0);
  const collected = useRef(false);
  const generation = useRef(0);
  const callbacks = useRef({ collect, settle });
  useEffect(() => { callbacks.current = { collect, settle }; });
  const running = playing && allowed && !reduced && !complete;

  const [previousReduced, setPreviousReduced] = useState(reduced);
  if (previousReduced !== reduced) {
    setPreviousReduced(reduced);
    if (reduced) setPlaying(false);
  }
  useEffect(() => { if (reduced) callbacks.current.settle(); }, [reduced]);

  useEffect(() => {
    if (!running) return;
    const version = generation.current;
    let started = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    function schedule() {
      timer = setTimeout(tick, Math.max(0, (collected.current ? 2800 : 2100) - elapsed.current));
    }
    function tick() {
      if (!alive || version !== generation.current) return;
      const now = performance.now();
      elapsed.current += now - started;
      started = now;
      if (!collected.current && elapsed.current >= 2100) {
        collected.current = true;
        callbacks.current.collect(beat, elapsed.current >= 2800);
      }
      if (elapsed.current >= 2800) {
        elapsed.current = 0;
        collected.current = false;
        alive = false;
        if (beat === count - 1) { setComplete(true); setPlaying(false); }
        else setBeat(beat + 1);
      } else schedule();
    }
    schedule();
    return () => {
      clearTimeout(timer);
      if (alive && version === generation.current) elapsed.current += performance.now() - started;
      alive = false;
    };
  }, [beat, count, running]);

  const reset = useCallback((next: number, play = false) => {
    generation.current += 1;
    setRevision(value => value + 1);
    elapsed.current = 0;
    collected.current = false;
    setBeat(next);
    setComplete(false);
    setPlaying(play);
  }, []);
  return { beat, revision, playing, complete, running, setPlaying, reset };
}
