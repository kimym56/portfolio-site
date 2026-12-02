"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Brysbaert (2019): English nonfiction averages 238 wpm (most adults: 175–300).
// Use a conservative 200 wpm for this guided story; individual reading rates vary.
// https://doi.org/10.1016/j.jml.2019.104047
export const ABOUT_READING_WORD_MS = 60000 / 200;
export const ABOUT_READING_FADE_MS = 420;
export const ABOUT_READING_PAUSE_MS = 250;
export const ABOUT_READING_SENTENCE_PAUSE_MS = 700;
export const ABOUT_STACK_FLIGHT_MS = 720;
export const ABOUT_STACK_STAGGER_MS = 60;

const isLexicalWord = /[\p{L}\p{N}]/u;

export interface AboutBeatToken {
  text: string;
  lexical: boolean;
  wordIndex: number;
  delay: number;
  lastWord: boolean;
}

/** Precomputes word fade delays with a brief hold after stacked terms and mid-sentence commas. */
export function buildAboutBeatSchedule(parts: readonly { text: string; skills?: readonly string[] }[]) {
  const tokenLists = parts.map(part => part.text.split(/(\s+)/));
  const wordCount = tokenLists.flat().filter(token => isLexicalWord.test(token)).length;
  let revealIndex = -1;
  let currentDelay = 0;
  let lastDelay = 0;
  let pendingPause = false;

  const partTokens: AboutBeatToken[][] = tokenLists.map((tokens, partIndex) => {
    const hasSkills = Boolean(parts[partIndex].skills?.length);
    const lastLexicalInPart = hasSkills
      ? tokens.reduce((last, token, idx) => (isLexicalWord.test(token) ? idx : last), -1)
      : -1;

    return tokens.map((text, tokenIndex) => {
      if (/\s+/.test(text)) return { text, lexical: false, wordIndex: -1, delay: 0, lastWord: false };
      const lexical = isLexicalWord.test(text);
      if (lexical) {
        revealIndex += 1;
        if (revealIndex > 0) {
          currentDelay += pendingPause ? ABOUT_READING_FADE_MS + ABOUT_READING_PAUSE_MS : ABOUT_READING_WORD_MS;
        }
        lastDelay = currentDelay;
        pendingPause = text.endsWith(",") || tokenIndex === lastLexicalInPart;
      } else if (text.includes(",")) {
        pendingPause = true;
      }
      return {
        text,
        lexical,
        wordIndex: Math.max(0, revealIndex),
        delay: lexical ? currentDelay : lastDelay,
        lastWord: lexical && revealIndex === wordCount - 1,
      };
    });
  });

  const readEnd = wordCount > 0 ? lastDelay + ABOUT_READING_FADE_MS : 0;
  const trimmedParts = parts.map(part => part.text).join("").trimEnd();
  const endsWithSentence = /[.!?]$/.test(trimmedParts);
  return { partTokens, wordCount, readEnd, endsWithSentence };
}

export function getAboutReadingTiming(readEnd: number, stackCount = 0, endsWithSentence = false) {
  // This estimate is display-only. The native reveal completion barrier arms the post-reading clock.
  const collectAt = stackCount > 0 ? 180 : 0;
  const advanceAt = stackCount > 0
    ? collectAt + ABOUT_STACK_FLIGHT_MS + (stackCount - 1) * ABOUT_STACK_STAGGER_MS + 80
    : endsWithSentence
      ? ABOUT_READING_SENTENCE_PAUSE_MS
      : ABOUT_READING_PAUSE_MS;
  return { readEnd, collectAt, advanceAt };
}

/** Native beat completion gates the prose hold and final AI arrival; source flights run alongside reading. */
export function useAboutReading(timings: readonly ReturnType<typeof getAboutReadingTiming>[], allowed: boolean, reduced: boolean, collect: (beat: number, overdue: boolean) => void, settle: () => void, playbackRate = 1) {
  const [position, setPosition] = useState({ beat: 0, revision: 0, readComplete: false });
  const { beat, revision, readComplete } = position;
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

  const setReadingComplete = useCallback((finishedBeat: number, finishedRevision: number, value: boolean) => {
    setPosition(current => current.beat !== finishedBeat || current.revision !== finishedRevision || current.readComplete === value
      ? current : { ...current, readComplete: value });
  }, []);

  useEffect(() => {
    if (!readComplete) {
      // Recreated reveals require a fresh hold; ordinary pause/hidden time keeps its remainder.
      if (!collected.current) elapsed.current = 0;
      return;
    }
    if (!running) return;
    const version = generation.current;
    let started = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    const rate = playbackRate > 0 ? playbackRate : 1;
    const { collectAt, advanceAt } = timings[beat];
    function schedule() {
      timer = setTimeout(tick, Math.max(0, ((collected.current ? advanceAt : collectAt) - elapsed.current) / rate));
    }
    function tick() {
      if (!alive || version !== generation.current) return;
      const now = performance.now();
      elapsed.current += (now - started) * rate;
      started = now;
      if (!collected.current && elapsed.current >= collectAt) {
        collected.current = true;
        callbacks.current.collect(beat, elapsed.current >= advanceAt);
      }
      if (elapsed.current >= advanceAt) {
        elapsed.current = 0;
        collected.current = false;
        alive = false;
        if (beat === timings.length - 1) { setComplete(true); setPlaying(false); }
        else setPosition(current => ({ ...current, beat: beat + 1, readComplete: false }));
      } else schedule();
    }
    schedule();
    return () => {
      clearTimeout(timer);
      if (alive && version === generation.current) elapsed.current += (performance.now() - started) * rate;
      alive = false;
    };
  }, [beat, timings, running, readComplete, playbackRate]);

  const reset = useCallback((next: number, play = false) => {
    generation.current += 1;
    setPosition(current => ({ beat: next, revision: current.revision + 1, readComplete: false }));
    elapsed.current = 0;
    collected.current = false;
    setComplete(false);
    setPlaying(play);
  }, []);
  const finish = useCallback(() => {
    generation.current += 1;
    setPosition(current => ({ beat: timings.length - 1, revision: current.revision + 1, readComplete: true }));
    elapsed.current = 0;
    collected.current = true;
    setComplete(true);
    setPlaying(false);
  }, [timings.length]);
  return { beat, revision, readComplete, setReadingComplete, playing, complete, running, setPlaying, reset, finish };
}
