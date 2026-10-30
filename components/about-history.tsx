"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { SITE_COPY } from "@/lib/site-copy";
import type { AboutPhoto } from "@/types/site";
import { useAboutReading } from "./use-about-reading";
import styles from "./about-history.module.css";

const chapters = SITE_COPY.about.chapters;
const beats = chapters.flatMap((chapter, paragraph) => chapter.beats.map(beat => ({ ...beat, paragraph })));
const isWord = /[\p{L}\p{N}]/u;
const wordCounts = beats.map(beat => beat.parts.flatMap(part => part.text.split(/(\s+)/)).filter(word => isWord.test(word)).length);
const labels = [...new Set(beats.flatMap(beat => beat.parts.flatMap(part => part.skills ?? [])))];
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

type Flight = { animation: Animation; node: HTMLElement };
export function AboutHistory() {
  const environment = useSyncExternalStore(subscribeEnvironment, getEnvironment, () => "loading");
  const [earned, setEarned] = useState<string[]>([]);
  const earnedRef = useRef(new Set<string>());
  const [flying, setFlying] = useState<string[]>([]);
  const flights = useRef(new Map<string, Flight>());
  const [keyboard, setKeyboard] = useState(false);
  const [preview, setPreview] = useState<AboutPhoto | null>(null);
  const [readyImages, setReadyImages] = useState<string[]>([]);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const sources = useRef(new Map<string, HTMLSpanElement>());
  const destinations = useRef(new Map<string, HTMLLIElement>());
  const [image, setImage] = useState(chapters[0].image);
  const settle = useCallback(() => {
    for (const { animation, node } of flights.current.values()) { animation.cancel(); node.remove(); }
    flights.current.clear();
    setFlying([]);
  }, []);
  const earn = useCallback((skills: string[]) => {
    skills.forEach(skill => earnedRef.current.add(skill));
    setEarned([...earnedRef.current]);
  }, []);
  const collect = useCallback((index: number, overdue: boolean) => {
    setKeyboard(false);
    const newLabels = beats[index].parts.flatMap(part => part.skills ?? []).filter(skill => !earnedRef.current.has(skill));
    // Finish all reads before any overlay writes. Hidden slots retain measurable geometry.
    const geometry = newLabels.map(skill => ({ skill, source: sources.current.get(`${index}:${skill}`)?.getBoundingClientRect(), target: destinations.current.get(skill)?.getBoundingClientRect() }));
    earn(newLabels);
    if (overdue || environment !== "visible" || !Element.prototype.animate) return;
    let ordinal = 0;
    for (const { skill, source, target } of geometry) {
      if (!source?.width || !target?.width || !target.height) continue;
      const node = document.createElement("span");
      node.className = `${styles.chip} ${styles.flight}`;
      node.textContent = skill;
      node.dataset.skillFlight = skill;
      node.setAttribute("aria-hidden", "true");
      Object.assign(node.style, { left: `${target.left}px`, top: `${target.top}px`, width: `${target.width}px`, height: `${target.height}px` });
      document.body.appendChild(node);
      const dx = source.left + source.width / 2 - target.left - target.width / 2;
      const dy = source.top + source.height / 2 - target.top - target.height / 2;
      const animation = node.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(.96)`, opacity: 0 },
        { opacity: 1, offset: .15 },
        { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
      ], { duration: 460, delay: ordinal++ * 40, easing: "cubic-bezier(.645,.045,.355,1)", fill: "both" });
      const flight = { animation, node };
      flights.current.set(skill, flight);
      const finish = () => {
        if (flights.current.get(skill) !== flight) return;
        flights.current.delete(skill);
        node.remove();
        animation.cancel();
        setFlying([...flights.current.keys()]);
      };
      void animation.finished.then(finish, finish);
    }
    setFlying([...flights.current.keys()]);
  }, [earn, environment]);
  const reading = useAboutReading(beats.length, environment === "visible" && (readyImages.includes(image) || failedImages.includes(image)), environment === "reduced", collect, settle);
  const activeIndex = beats[reading.beat].paragraph;
  const automaticPhoto = automaticPhotos[reading.beat];
  const displayed = preview ?? automaticPhoto;
  // A hover selection lasts until the next automatic photo change.
  if (image !== automaticPhoto.image) {
    setImage(automaticPhoto.image);
    setPreview(null);
  }

  useEffect(() => {
    for (const { animation } of flights.current.values()) {
      if (reading.running) animation.play(); else animation.pause();
    }
  }, [reading.running]);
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
      for (const { animation, node } of ownedFlights.values()) { animation.cancel(); node.remove(); }
      ownedFlights.clear();
    };
  }, [settle]);

  function select(index: number, fromKeyboard: boolean) {
    setPreview(null);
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
    settle(); earnedRef.current.clear(); setEarned([]); setKeyboard(fromKeyboard); reading.reset(0, true);
  }
  const playbackLabel = environment === "reduced" ? "Select a chapter" : reading.complete ? "Replay story" : reading.playing ? "Pause story" : "Resume story";
  const playbackHelp = `${playbackLabel}. Use Left or Right arrow keys to select a chapter; Home or End to jump.`;
  function togglePlayback(fromKeyboard: boolean) {
    if (environment === "reduced") return;
    if (reading.complete) replay(fromKeyboard);
    else { setKeyboard(fromKeyboard); reading.setPlaying(!reading.playing); }
  }
  return (
    <section className={`${styles.history} page-stagger page-stagger-2`} aria-label="My story" data-keyboard={keyboard} data-running={reading.running} data-complete={reading.complete} data-reading-beat={reading.beat}>
      <div className={styles.content}>
      <div className={styles.storyColumn}>
      <ol className={styles.story} aria-label="Experiences" title={playbackLabel}
        data-paused={!reading.playing && !reading.complete && environment === "visible"}
        onClick={event => {
          if (!(event.target instanceof Element) || event.target.closest("[data-photo-word]") ||
              window.getSelection()?.isCollapsed === false) return;
          if (environment === "reduced") {
            const chapter = event.target.closest<HTMLElement>("[data-chapter-index]");
            if (chapter) select(Number(chapter.dataset.chapterIndex), event.detail === 0);
          } else togglePlayback(event.detail === 0);
        }}>
        {chapters.map((chapter, index) => <li key={chapter.id} data-chapter-index={index}>
          <div className={styles.paragraph}>
          {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-description is a global ARIA 1.2 attribute. */}
          <button type="button" className={styles.paragraphSelect} aria-label={chapter.beats.map(beat => beat.parts.map(part => part.text).join("")).join(" ")} ref={node => { buttons.current[index] = node; }} aria-current={activeIndex === index ? "step" : undefined}
            aria-pressed={environment === "reduced" ? undefined : reading.playing && !reading.complete}
            aria-description={playbackHelp}
            onKeyDown={event => navigate(event, index)} />
          <span className={styles.paragraphText}>
            {chapter.beats.map((beat, local) => {
              const beatIndex = beats.findIndex(item => item.paragraph === index) + local;
              let revealIndex = -1;
              return <Fragment key={local}>{local > 0 && " "}<span key={`${beatIndex}:${reading.revision}`} className={styles.beat} data-beat={beatIndex} data-active={reading.beat === beatIndex} data-past={beatIndex < reading.beat}>
                {beat.parts.map((part, partIndex) => {
                  const words = part.text.split(/(\s+)/).map((word, wordIndex) => {
                    if (/\s+/.test(word)) return word;
                    if (isWord.test(word)) revealIndex += 1;
                    return <span className={styles.word} key={wordIndex} data-reading-word={Math.max(0, revealIndex)}
                      style={{ animationDelay: `${Math.max(0, revealIndex) * 1680 / Math.max(1, wordCounts[beatIndex] - 1)}ms` }}>{word}</span>;
                  });
                  const photo = part.photo === true ? chapter : part.photo;
                  return <span key={partIndex} data-skill-source={part.skills?.join(",")} data-transferring={part.skills?.some(skill => flying.includes(skill))}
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
        <li className={styles.pauseCue} aria-hidden="true"><Play size={12} fill="currentColor" />Paused</li>
      </ol>
      <div className={styles.skills} role="group" aria-label="Tech stack">
        <ul className={styles.skillList}>{labels.map(skill => {
          const visible = earned.includes(skill) && !flying.includes(skill);
          return <li key={skill} className={styles.chip} data-skill={skill} data-earned={earned.includes(skill)} aria-hidden={!visible} style={{ visibility: visible ? "visible" : "hidden" }} ref={node => { if (node) destinations.current.set(skill, node); else destinations.current.delete(skill); }}>{skill}</li>;
        })}</ul>
      </div>
      </div>
      <figure className={styles.visual}>
        <div className={styles.photoFrame} id="about-story-photo">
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
  );
}
