"use client";

import Image from "next/image";
import { FastForward, ImagePlay, Pause, Play, Rabbit, RotateCcw, SkipForward, Snail, Turtle, Zap } from "lucide-react";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { SITE_COPY } from "@/lib/site-copy";
import { useDevFeaturesEnabled } from "./dev-features-toggle";
import type { AboutPhoto } from "@/types/site";
import { ABOUT_READING_FADE_MS, ABOUT_STACK_FLIGHT_MS, ABOUT_STACK_STAGGER_MS, buildAboutBeatSchedule, getAboutReadingTiming, useAboutReading } from "./use-about-reading";
import styles from "./about-history.module.css";
import controlStyles from "./grid-overlay-toggle.module.css";

const chapters = SITE_COPY.about.chapters;
const beats = chapters.flatMap((chapter, paragraph) => chapter.beats.map(beat => ({ ...beat, paragraph })));
const schedules = beats.map(beat => buildAboutBeatSchedule(beat.parts));
const aiTools = SITE_COPY.about.techStack.map(item => item.label);
const aiToolSet = new Set(aiTools);
const allSkills = beats.flatMap(beat => beat.parts.flatMap(part => part.skills ?? []));
const labels = [...new Set(allSkills)].filter(skill => !aiToolSet.has(skill));
const timings = schedules.map(schedule => getAboutReadingTiming(
  schedule.readEnd,
  0,
  schedule.endsWithSentence,
));
const estimatedReadingMs = timings.reduce((total, timing) => total + timing.readEnd + timing.advanceAt, 0);
const automaticPhotos = beats.map(beat => {
  const photo = beat.parts.find(part => typeof part.photo === "object")?.photo;
  return typeof photo === "object" ? photo : chapters[beat.paragraph];
});
const photos = [...chapters, ...automaticPhotos].filter((photo, index, all) => all.findIndex(other => other.image === photo.image) === index);
function subscribeEnvironment(listener: () => void) {
  const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  motion?.addEventListener("change", listener);
  document.addEventListener("visibilitychange", listener);
  return () => { motion?.removeEventListener("change", listener); document.removeEventListener("visibilitychange", listener); };
}
const getEnvironment = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== false
  ? "reduced" : document.visibilityState === "visible" ? "visible" : "hidden";

const PLAYBACK_SPEEDS = [
  { rate: 0.1, label: "0.1×", title: "Slow · 0.1×", ariaLabel: "Set playback speed to 0.1×", icon: Snail },
  { rate: 0.25, label: "0.25×", title: "Slow · 0.25×", ariaLabel: "Set playback speed to quarter speed", icon: Turtle },
  { rate: 0.5, label: "0.5×", title: "Slow · 0.5×", ariaLabel: "Set playback speed to half speed", icon: Turtle },
  { rate: 1, label: "1×", title: "Play · 1×", ariaLabel: "Set playback speed to normal speed", icon: ImagePlay },
  { rate: 1.5, label: "1.5×", title: "Fast · 1.5×", ariaLabel: "Set playback speed to 1.5×", icon: Rabbit },
  { rate: 2, label: "2×", title: "Fast · 2×", ariaLabel: "Set playback speed to double speed", icon: FastForward },
  { rate: 4, label: "4×", title: "Fast · 4×", ariaLabel: "Set playback speed to quadruple speed", icon: Zap },
] as const;

function applyAnimationRate(animations: readonly Animation[] | undefined, rate: number) {
  for (const animation of animations ?? []) {
    if (typeof animation.updatePlaybackRate === "function") animation.updatePlaybackRate(rate);
    else animation.playbackRate = rate;
  }
}

type Flight = { animations: Animation[]; node: HTMLElement };
type SourceReadiness = { beat: number; revision: number; parts: Map<number, string[]> };
export function AboutHistory() {
  const devFeaturesEnabled = useDevFeaturesEnabled();
  const environment = useSyncExternalStore(subscribeEnvironment, getEnvironment, () => "loading");
  const [earned, setEarned] = useState<string[]>([]);
  const earnedRef = useRef(new Set<string>());
  const [flying, setFlying] = useState<string[]>([]);
  const flights = useRef(new Map<string, Flight>());
  const [keyboard, setKeyboard] = useState(false);
  const [preview, setPreview] = useState<AboutPhoto | null>(null);
  const [skillsRevealed, setSkillsRevealed] = useState(false);
  const [readyImages, setReadyImages] = useState<string[]>([]);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const playbackButtonRef = useRef<HTMLButtonElement>(null);
  const sources = useRef(new Map<string, HTMLSpanElement>());
  const story = useRef<HTMLOListElement>(null);
  const readySources = useRef<SourceReadiness | null>(null);
  const flushSources = useRef<() => void>(() => {});
  const completedFallbackWords = useRef(new WeakSet<HTMLElement>());
  const destinations = useRef(new Map<string, HTMLLIElement>());
  const [image, setImage] = useState(chapters[0].image);
  const photoFrame = useRef<HTMLDivElement>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const playbackRateRef = useRef(1);
  const effectivePlaybackRate = environment === "visible" ? playbackRate : 1;
  const settle = useCallback(() => {
    for (const { animations, node } of flights.current.values()) { animations.forEach(animation => animation.cancel()); node.remove(); }
    flights.current.clear();
    setFlying([]);
  }, []);
  const earn = useCallback((skills: string[]) => {
    skills.forEach(skill => earnedRef.current.add(skill));
    setEarned([...earnedRef.current]);
  }, []);
  const collect = useCallback((index: number, sourceSkills: string[]) => {
    const newLabels = sourceSkills.filter(skill => !earnedRef.current.has(skill));
    if (newLabels.length === 0) return;
    setKeyboard(false);
    if (environment !== "visible" || !Element.prototype.animate) { earn(newLabels); return; }
    // Finish all reads before any overlay writes. Hidden slots retain measurable geometry.
    const geometry = newLabels.map(skill => {
      const sourceElement = sources.current.get(`${index}:${skill}`);
      const targetElement = destinations.current.get(skill);
      const source = sourceElement ? [...sourceElement.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0).at(-1) : undefined;
      const sourceFontSize = sourceElement ? parseFloat(getComputedStyle(sourceElement).fontSize) : NaN;
      const targetFontSize = targetElement ? parseFloat(getComputedStyle(targetElement).fontSize) : NaN;
      const initialScale = Number.isFinite(sourceFontSize) && sourceFontSize > 0 && Number.isFinite(targetFontSize) && targetFontSize > 0
        ? Math.min(1.5, Math.max(1, sourceFontSize / targetFontSize)) : 1;
      return { skill, source, target: targetElement?.getBoundingClientRect(), initialScale };
    });
    earn(newLabels);
    let ordinal = 0;
    for (const { skill, source, target, initialScale } of geometry) {
      if (!source?.width || !target?.width || !target.height) continue;
      const node = document.createElement("span");
      node.className = `${styles.chip} ${styles.flight}`;
      const surface = document.createElement("span");
      surface.className = styles.flightSurface;
      surface.dataset.skillSurface = "";
      surface.style.opacity = "0";
      node.append(surface, document.createTextNode(skill));
      node.dataset.skillFlight = skill;
      node.setAttribute("aria-hidden", "true");
      Object.assign(node.style, { left: `${target.left}px`, top: `${target.top}px`, width: `${target.width}px`, height: `${target.height}px`, transformOrigin: "center center", opacity: "0" });
      document.body.appendChild(node);
      const dx = source.left + source.width / 2 - target.left - target.width / 2;
      const dy = source.top + source.height / 2 - target.top - target.height / 2;
      // Sample a shallow quadratic arc once; the browser owns the entire flight.
      // Keep the bend proportional on short trips, and settle without overshoot.
      const bend = Math.min(28, Math.hypot(dx, dy) * .12);
      const keyframes = Array.from({ length: 17 }, (_, step) => {
        const progress = step / 16;
        const remaining = 1 - progress;
        const x = dx * remaining;
        const y = dy * remaining - 2 * remaining * progress * bend;
        const scale = 1 + (initialScale - 1) * remaining;
        return { transform: `translate(${x}px, ${y}px) scale(${scale})` };
      });
      // Delayed copies stay invisible until departure instead of piling up on the phrase.
      const timing = { duration: ABOUT_STACK_FLIGHT_MS, delay: ordinal++ * ABOUT_STACK_STAGGER_MS, fill: "forwards" as const };
      const animation = node.animate(keyframes, { ...timing, easing: "cubic-bezier(.645,.045,.355,1)" });
      const text = node.animate([{ opacity: 0, offset: 0 }, { opacity: 1, offset: 120 / ABOUT_STACK_FLIGHT_MS }, { opacity: 1, offset: 1 }], { ...timing, easing: "linear" });
      const background = surface.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 360 / ABOUT_STACK_FLIGHT_MS }, { opacity: 1, offset: 600 / ABOUT_STACK_FLIGHT_MS }, { opacity: 1, offset: 1 }], { ...timing, easing: "linear" });
      // All three effects share the same timeline origin; easing cannot distort opacity timings.
      const origin = document.timeline.currentTime;
      if (origin !== null) for (const effect of [animation, text, background]) effect.startTime = origin;
      applyAnimationRate([animation, text, background], playbackRateRef.current);
      const flight = { animations: [animation, text, background], node };
      flights.current.set(skill, flight);
      const finish = () => {
        if (flights.current.get(skill) !== flight) return;
        flights.current.delete(skill);
        node.remove();
        flight.animations.forEach(effect => effect.cancel());
        setFlying([...flights.current.keys()]);
      };
      void animation.finished.then(finish, finish);
    }
    setFlying([...flights.current.keys()]);
  }, [earn, environment]);
  const collectAiOnAdvance = useCallback(() => {}, []);
  const reading = useAboutReading(timings, environment === "visible" && (readyImages.includes(image) || failedImages.includes(image)), environment === "reduced", collectAiOnAdvance, settle, effectivePlaybackRate);
  const { beat: readingBeat, revision: readingRevision, running: readingRunning, complete: readingComplete, setReadingComplete } = reading;
  useLayoutEffect(() => {
    playbackRateRef.current = effectivePlaybackRate;
    applyAnimationRate(story.current?.getAnimations?.({ subtree: true }), effectivePlaybackRate);
    for (const { animations } of flights.current.values()) applyAnimationRate(animations, effectivePlaybackRate);
  }, [effectivePlaybackRate, readingBeat, readingRevision]);
  useLayoutEffect(() => {
    if (environment !== "visible" || readingComplete) return;
    const active = story.current?.querySelector<HTMLElement>(`[data-beat="${readingBeat}"]`);
    if (readySources.current?.beat !== readingBeat || readySources.current.revision !== readingRevision) {
      readySources.current = { beat: readingBeat, revision: readingRevision, parts: new Map() };
    }
    const ready = readySources.current;
    let alive = true;
    const cleanups: (() => void)[] = [];
    const waitForWords = (words: HTMLElement[], complete: () => void, pending?: () => void) => {
      let done = false;
      const finish = () => {
        if (!alive || done || readySources.current !== ready) return;
        done = true;
        complete();
      };
      if (typeof Element.prototype.getAnimations === "function") {
        const animations = words.flatMap(word => word.getAnimations());
        if (animations.some(animation => animation.playState !== "finished")) pending?.();
        void Promise.all(animations.map(animation => animation.finished)).then(finish, () => {});
      } else if (words.length === 0 || words.every(word => getComputedStyle(word).animationName === "none")) {
        finish();
      } else {
        // Keep lexical completions across ordinary pause/visibility reattachment.
        const finished = completedFallbackWords.current;
        const check = () => { if (words.every(word => finished.has(word))) finish(); };
        const onEnd = (event: Event) => {
          if (words.includes(event.target as HTMLElement)) finished.add(event.target as HTMLElement);
          check();
        };
        const onStart = (event: Event) => {
          if (!words.includes(event.target as HTMLElement)) return;
          finished.delete(event.target as HTMLElement);
          done = false;
          pending?.();
        };
        for (const name of ["animationend", "webkitAnimationEnd"]) active?.addEventListener(name, onEnd);
        for (const name of ["animationstart", "webkitAnimationStart"]) active?.addEventListener(name, onStart);
        cleanups.push(() => {
          for (const name of ["animationend", "webkitAnimationEnd"]) active?.removeEventListener(name, onEnd);
          for (const name of ["animationstart", "webkitAnimationStart"]) active?.removeEventListener(name, onStart);
        });
        check();
      }
    };
    const lexicalWords = (element: Element | null | undefined) => [...element?.querySelectorAll<HTMLElement>('[data-reading-lexical="true"]') ?? []];
    waitForWords(lexicalWords(active), () => setReadingComplete(readingBeat, readingRevision, true),
      () => setReadingComplete(readingBeat, readingRevision, false));
    beats[readingBeat].parts.forEach((part, partIndex) => {
      if (!part.skills?.length) return;
      const source = sources.current.get(`${readingBeat}:${part.skills[0]}`);
      waitForWords(lexicalWords(source), () => {
        ready.parts.set(partIndex, part.skills!);
        flushSources.current();
      }, () => ready.parts.delete(partIndex));
    });
    return () => { alive = false; cleanups.forEach(cleanup => cleanup()); };
  }, [environment, readingBeat, readingRevision, readingComplete, setReadingComplete]);
  useLayoutEffect(() => {
    flushSources.current = () => {
      const ready = readySources.current;
      if (!readingRunning || ready?.beat !== readingBeat || ready.revision !== readingRevision) return;
      for (const [part, skills] of ready.parts) {
        ready.parts.delete(part);
        collect(readingBeat, skills);
      }
    };
    flushSources.current();
  }, [readingRunning, readingBeat, readingRevision, collect]);
  const activeIndex = beats[reading.beat].paragraph;
  const aiStacked = aiTools.every(tool => earned.includes(tool) && !flying.includes(tool));
  const aiEra = reading.beat === beats.length - 1 || (activeIndex === chapters.length - 1 && aiTools.some(tool => earned.includes(tool)));
  const automaticPhoto = automaticPhotos[reading.beat];
  const displayed = preview ?? automaticPhoto;
  function selectPlaybackSpeed(rate: number) {
    setPlaybackRate(rate);
    setKeyboard(false);
    if (reading.complete) replay(false);
    else if (!reading.playing && environment === "visible") reading.setPlaying(true);
  }
  useLayoutEffect(() => {
    applyAnimationRate(photoFrame.current?.getAnimations?.({ subtree: true }), effectivePlaybackRate);
  }, [displayed.image, effectivePlaybackRate]);
  // A hover selection lasts until the next automatic photo change.
  if (image !== automaticPhoto.image) {
    setImage(automaticPhoto.image);
    setPreview(null);
  }

  const flightsActive = (reading.playing || reading.complete) && environment === "visible";
  useEffect(() => {
    for (const { animations } of flights.current.values()) {
      for (const animation of animations) { if (flightsActive) animation.play(); else animation.pause(); }
    }
  }, [flightsActive]);
  useEffect(() => {
    const ownedFlights = flights.current;
    window.addEventListener("resize", settle);
    window.addEventListener("scroll", settle, true);
    document.fonts?.addEventListener("loadingdone", settle);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(settle);
    buttons.current.forEach(node => { if (node) observer?.observe(node); });
    return () => {
      window.removeEventListener("resize", settle);
      window.removeEventListener("scroll", settle, true);
      document.fonts?.removeEventListener("loadingdone", settle);
      observer?.disconnect();
      for (const { animations, node } of ownedFlights.values()) { animations.forEach(animation => animation.cancel()); node.remove(); }
      ownedFlights.clear();
    };
  }, [settle]);

  function select(index: number, fromKeyboard: boolean) {
    setPreview(null);
    setSkillsRevealed(false);
    readySources.current = null;
    settle();
    earn(beats.filter(beat => beat.paragraph < index + (environment === "reduced" ? 1 : 0)).flatMap(beat => beat.parts.flatMap(part => part.skills ?? [])));
    reading.reset(beats.findIndex(beat => beat.paragraph === index));
    setKeyboard(fromKeyboard);
  }
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "ArrowRight" ? (index + 1) % chapters.length : event.key === "ArrowLeft" ? (index + chapters.length - 1) % chapters.length : event.key === "Home" ? 0 : event.key === "End" ? chapters.length - 1 : null;
    if (next === null) return;
    event.preventDefault(); select(next, true); buttons.current[next]?.focus();
  }
  function replay(fromKeyboard: boolean) {
    setPreview(null);
    setSkillsRevealed(false);
    readySources.current = null;
    settle(); earnedRef.current.clear(); setEarned([]); setKeyboard(fromKeyboard); reading.reset(0, true);
  }
  const chapterHelp = `${environment === "reduced" ? "Select a chapter. " : ""}Use Left or Right arrow keys to select a chapter; Home or End to jump.`;
  const playbackLabel = reading.complete ? "Replay story" : reading.playing ? "Pause story" : "Resume story";
  const playbackText = reading.complete ? "Replay" : reading.playing ? "Pause" : "Resume";
  const isFast = playbackRate === 2;
  function togglePlayback(fromKeyboard: boolean) {
    if (environment === "reduced") return;
    if (reading.complete) replay(fromKeyboard);
    else { setKeyboard(fromKeyboard); reading.setPlaying(!reading.playing); }
  }
  function toggleFastMode() {
    if (environment === "reduced" || reading.complete) return;
    setKeyboard(false);
    setPlaybackRate(current => current === 2 ? 1 : 2);
  }
  function skip(fromKeyboard: boolean) {
    if (environment === "reduced" || reading.complete) return;
    setPreview(null);
    setSkillsRevealed(false);
    readySources.current = null;
    settle();
    earn(allSkills);
    setKeyboard(fromKeyboard);
    reading.finish();
    if (fromKeyboard) playbackButtonRef.current?.focus();
  }
  function renderSlotChip(skill: string, isAiTool = false) {
    const visible = earned.includes(skill) && !flying.includes(skill);
    return (
      <li
        key={skill}
        className={styles.chip}
        data-skill={isAiTool ? undefined : skill}
        data-ai-tool={isAiTool ? skill : undefined}
        data-earned={earned.includes(skill)}
        aria-hidden={!visible}
        style={{ visibility: visible ? "visible" : "hidden" }}
        ref={node => { if (node) destinations.current.set(skill, node); else destinations.current.delete(skill); }}
      >
        {skill}
      </li>
    );
  }
  return (
    <>
    <section className={`${styles.history} page-stagger page-stagger-2`} aria-label="My story" data-keyboard={keyboard} data-reduced={environment === "reduced"} data-running={reading.running} data-complete={reading.complete} data-reading-beat={reading.beat} data-reading-complete={reading.readComplete}>
      <div className={styles.content}>
      <div className={styles.storyColumn}>
      <p className={styles.readingEstimate}>~{Math.max(1, Math.round(estimatedReadingMs / playbackRate / 1000))} sec read</p>
      <ol ref={story} className={styles.story} aria-label="Experiences"
        data-paused={!reading.playing && environment === "visible"}
        onClick={event => {
          if (environment !== "reduced") return;
          if (!(event.target instanceof Element) || event.target.closest("[data-photo-word]") ||
              window.getSelection()?.isCollapsed === false) return;
          const chapter = event.target.closest<HTMLElement>("[data-chapter-index]");
          if (chapter) select(Number(chapter.dataset.chapterIndex), event.detail === 0);
        }}>
        {chapters.map((chapter, index) => <li key={chapter.id} data-chapter-index={index}>
          <div className={styles.paragraph}>
          {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-description is a global ARIA 1.2 attribute. */}
          <button type="button" className={styles.paragraphSelect} aria-label={chapter.beats.map(beat => beat.parts.map(part => part.text).join("")).join(" ")} ref={node => { buttons.current[index] = node; }} aria-current={activeIndex === index ? "step" : undefined}
            aria-description={chapterHelp}
            onKeyDown={event => navigate(event, index)} />
          <span className={styles.paragraphText}>
            {chapter.beats.map((beat, local) => {
              const beatIndex = beats.findIndex(item => item.paragraph === index) + local;
              return <Fragment key={local}>{local > 0 && (beat.lineBreak ? <br /> : " ")}<span key={`${beatIndex}:${reading.revision}`} className={styles.beat} data-beat={beatIndex} data-active={reading.beat === beatIndex} data-past={beatIndex < reading.beat}>
                {beat.parts.map((part, partIndex) => {
                  const words = schedules[beatIndex].partTokens[partIndex].map((token, wordIndex) => {
                    if (/\s+/.test(token.text)) return token.text;
                    return <span className={styles.word} key={wordIndex} data-reading-word={token.wordIndex} data-reading-lexical={token.lexical || undefined} data-reading-last={token.lastWord || undefined}
                      style={{ animationDelay: `${token.delay}ms`, animationDuration: `${ABOUT_READING_FADE_MS}ms` }}>{token.text}</span>;
                  });
                  const photo = part.photo === true ? chapter : part.photo;
                  return <span key={partIndex} data-skill-source={part.skills?.join(",")} data-ai-source={part.ai || undefined} data-transferring={part.skills?.some(skill => flying.includes(skill))}
                    ref={node => { for (const skill of part.skills ?? []) { if (node) sources.current.set(`${beatIndex}:${skill}`, node); else sources.current.delete(`${beatIndex}:${skill}`); } }}>
                    {photo ? <button type="button" className={styles.photoWord} data-photo-word={chapter.id}
                      aria-label={`Show photo: ${part.text}`} aria-controls="about-story-photo" aria-pressed={preview?.image === photo.image}
                      onPointerEnter={event => {
                        if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
                        setKeyboard(false); setPreview(photo);
                      }}
                      onFocus={event => {
                        if (event.currentTarget.matches(":focus-visible")) { setKeyboard(true); setPreview(photo); }
                      }}
                      onClick={event => { setKeyboard(event.detail === 0); setPreview(photo); }}
                      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); setKeyboard(true); setPreview(null); } }}
                    >{words}</button> : <span aria-hidden="true">{words}</span>}
                  </span>;
                })}
              </span></Fragment>;
            })}
          </span>
          </div>
        </li>)}
        {environment === "visible" && (
          <li className={styles.pauseCue}>
            <button ref={playbackButtonRef} type="button" className={styles.playbackButton} aria-label={playbackLabel} onClick={event => togglePlayback(event.detail === 0)}>
              {reading.complete
                ? <RotateCcw size={12} aria-hidden="true" />
                : reading.playing
                  ? <Pause size={12} fill="currentColor" aria-hidden="true" />
                  : <Play size={12} fill="currentColor" aria-hidden="true" />}
              {playbackText}
            </button>
            {!reading.complete && (
              <>
                <button
                  type="button"
                  className={`${styles.playbackButton} ${styles.speedButton}`}
                  aria-label="2× speed"
                  aria-pressed={isFast}
                  onClick={() => toggleFastMode()}
                >
                  <FastForward size={12} fill="currentColor" aria-hidden="true" />
                  2×
                </button>
                <button type="button" className={styles.playbackButton} aria-label="Skip story" onClick={event => skip(event.detail === 0)}>
                  <SkipForward size={12} fill="currentColor" aria-hidden="true" />
                  Skip
                </button>
              </>
            )}
          </li>
        )}
      </ol>
      <div className={styles.skills} role="group" aria-label="Tech stack" data-ai-era={aiEra} data-ai-stacked={aiStacked} data-skills-revealed={reading.complete && aiEra && skillsRevealed ? "true" : undefined}>
        <ul
          className={styles.skillList}
          aria-label="Collected skills"
          onPointerUp={event => {
            if (!reading.complete || !aiEra || event.pointerType === "mouse") return;
            setSkillsRevealed(revealed => !revealed);
          }}
        >
          {labels.map(skill => renderSlotChip(skill))}
        </ul>
        <ul className={styles.aiStack} aria-label="AI workflow">{aiTools.map(tool => renderSlotChip(tool, true))}</ul>
      </div>
      </div>
      <figure className={styles.visual}>

        <div ref={photoFrame} className={styles.photoFrame} id="about-story-photo">
          {photos.map((photo, index) => <div key={photo.image} className={styles.photo} data-image-state={displayed.image === photo.image ? "active" : "inactive"} aria-hidden={displayed.image !== photo.image}>
            <Image src={photo.image} alt={displayed.image === photo.image ? displayed.imageAlt : ""} aria-hidden={displayed.image !== photo.image} fill priority={index === 0} loading={index === 0 ? undefined : "eager"} sizes="(max-width: 48rem) 100vw, 44vw"
              onLoad={() => setReadyImages(ready => ready.includes(photo.image) ? ready : [...ready, photo.image])}
              onError={() => setFailedImages(failed => failed.includes(photo.image) ? failed : [...failed, photo.image])} />
          </div>)}
          {photos.map(photo => <span key={photo.image} className={styles.photoNote} data-image-state={displayed.image === photo.image ? "active" : "inactive"} aria-hidden={displayed.image !== photo.image}>{photo.imageNote}</span>)}
          {failedImages.includes(displayed.image) && <p className={styles.fallback} role="status">Photo unavailable<span>You can still explore every chapter.</span></p>}
        </div>
      </figure>
      </div>
    </section>
        {(process.env.NODE_ENV === "development" || devFeaturesEnabled) && (
          <details className={styles.photoMotionTools} data-dev-feature="" onKeyDown={event => {
            if (event.key === "Escape") {
              event.stopPropagation();
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}>
            <summary className={controlStyles.button} aria-label="Photo transition tools" title="Photo transition tools">
              <ImagePlay size={18} className={controlStyles.icon} aria-hidden="true" focusable="false" />
            </summary>
            <div className={styles.photoMotionOptions}>
              {PLAYBACK_SPEEDS.map(({ rate, label, title, ariaLabel, icon: Icon }) => (
                <button key={rate} type="button" aria-controls="about-story-photo"
                  aria-label={ariaLabel}
                  aria-pressed={playbackRate === rate}
                  title={title}
                  onClick={event => {
                    event.currentTarget.closest("details")!.open = false;
                    selectPlaybackSpeed(rate);
                  }}>
                  <Icon size={14} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </details>
        )}
    </>
  );
}
