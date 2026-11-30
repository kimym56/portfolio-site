"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { SITE_COPY } from "@/lib/site-copy";
import styles from "./not-found-page-content.module.css";

const SUGGESTED_ROUTES = [
  { href: "/projects", label: SITE_COPY.nav.projects },
  { href: "/about", label: SITE_COPY.nav.about },
  { href: "/contact", label: SITE_COPY.nav.contact },
] as const;

const REST_ROTATION = -2.2;
const DRAG_LIMIT = 64;
const DRAG_RESISTANCE = 0.22;
const DRAG_THRESHOLD = 8;
const SNAP_RADIUS = 22;
const SPRING_SETTLE = { type: "spring" as const, duration: 0.5, bounce: 0.2 };
const LIFT_EASE = [0.23, 1, 0.32, 1] as const;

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

function resist(value: number, limit: number) {
  const abs = Math.abs(value);
  if (abs <= limit) return value;
  return Math.sign(value) * (limit + (abs - limit) * DRAG_RESISTANCE);
}

function unresist(value: number, limit: number) {
  const abs = Math.abs(value);
  if (abs <= limit) return value;
  return Math.sign(value) * (limit + (abs - limit) / DRAG_RESISTANCE);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function clampVelocity(value: number) {
  return clamp(value, -600, 600);
}

function MissingSheetEasterEgg() {
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    getReducedMotion,
    serverReducedMotion,
  );
  const [aligned, setAligned] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [snapReady, setSnapReady] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const alignedRef = useRef(aligned);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    alignedRef.current = aligned;
  }, [aligned]);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(REST_ROTATION);
  const scale = useMotionValue(1);

  const transform = useTransform(
    () =>
      `translate3d(${x.get().toFixed(2)}px, ${y.get().toFixed(2)}px, 0) rotate(${rotate.get().toFixed(2)}deg) scale(${scale.get().toFixed(4)})`,
  );

  const settleTo = (nextAligned: boolean, carryVelocity = false) => {
    const targetRotate = nextAligned ? 0 : REST_ROTATION;
    if (reducedMotion) {
      x.stop();
      y.stop();
      rotate.stop();
      scale.stop();
      x.set(0);
      y.set(0);
      rotate.set(targetRotate);
      scale.set(1);
      return;
    }

    const vx = carryVelocity ? clampVelocity(x.getVelocity()) : 0;
    const vy = carryVelocity ? clampVelocity(y.getVelocity()) : 0;
    animate(x, 0, { ...SPRING_SETTLE, velocity: vx });
    animate(y, 0, { ...SPRING_SETTLE, velocity: vy });
    animate(rotate, targetRotate, SPRING_SETTLE);
    animate(scale, 1, SPRING_SETTLE);
  };

  useEffect(() => {
    if (!reducedMotion) return;
    dragRef.current = null;
    x.stop();
    y.stop();
    rotate.stop();
    scale.stop();
    x.set(0);
    y.set(0);
    rotate.set(alignedRef.current ? 0 : REST_ROTATION);
    scale.set(1);
  }, [reducedMotion, rotate, scale, x, y]);

  useEffect(
    () => () => {
      x.stop();
      y.stop();
      rotate.stop();
      scale.stop();
    },
    [rotate, scale, x, y],
  );

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (
      reducedMotion ||
      dragRef.current ||
      event.button !== 0 ||
      !event.isPrimary
    ) {
      return;
    }

    x.stop();
    y.stop();
    rotate.stop();
    scale.stop();
    suppressClickRef.current = false;

    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: unresist(x.get(), DRAG_LIMIT),
      startY: unresist(y.get(), DRAG_LIMIT),
      moved: false,
    };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // jsdom or unsupported synthetic pointers
    }
    setDragging(true);
    animate(scale, 1.02, { duration: 0.16, ease: LIFT_EASE });
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;

    const dx = event.clientX - current.startClientX;
    const dy = event.clientY - current.startClientY;

    if (!current.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      current.moved = true;
    }

    if (!current.moved) return;

    const nextX = resist(current.startX + dx, DRAG_LIMIT);
    const nextY = resist(current.startY + dy, DRAG_LIMIT);
    const distanceFromCenter = Math.hypot(nextX, nextY);
    const inSnapZone = distanceFromCenter <= SNAP_RADIUS;

    x.set(nextX);
    y.set(nextY);
    rotate.set(
      inSnapZone
        ? (nextX / SNAP_RADIUS) * 0.6
        : clamp(REST_ROTATION + nextX * 0.09, -10, 10),
    );
    setSnapReady(inSnapZone);
  };

  const releaseDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;

    dragRef.current = null;
    setDragging(false);
    setSnapReady(false);

    if (current.moved) {
      suppressClickRef.current = true;
      const inSnapZone = Math.hypot(x.get(), y.get()) <= SNAP_RADIUS;
      setAligned(inSnapZone);
      settleTo(inSnapZone, true);
    } else {
      animate(scale, 1, { duration: 0.16, ease: LIFT_EASE });
    }
  };

  const handleClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    const nextAligned = !aligned;
    setAligned(nextAligned);
    settleTo(nextAligned, false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape" && aligned) {
      event.preventDefault();
      setAligned(false);
      settleTo(false, false);
    }
  };

  return (
    <div className={styles.visual}>
      <div
        className={styles.slot}
        data-aligned={aligned}
        data-snap-ready={snapReady}
      >
        <span className={styles.corner} aria-hidden="true" />
        <span className={styles.corner} aria-hidden="true" />
        <span className={styles.corner} aria-hidden="true" />
        <span className={styles.corner} aria-hidden="true" />
        <span className={styles.guideH} aria-hidden="true" />
        <span className={styles.guideV} aria-hidden="true" />

        <motion.button
          type="button"
          className={styles.sheet}
          style={{ transform }}
          data-aligned={aligned}
          data-dragging={dragging}
          aria-pressed={aligned}
          aria-label="Align the 404 sheet to the grid"
          aria-description="Drag the paper sheet inside its frame or press to align it to the grid."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={releaseDrag}
          onPointerCancel={releaseDrag}
          onLostPointerCapture={releaseDrag}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
        >
          <span className={styles.sheetHeader} aria-hidden="true">
            <span>04 / 04</span>
            <span className={styles.statusStack}>
              <span className={styles.statusDefault}>
                {SITE_COPY.notFound.sheetStatus}
              </span>
              <span className={styles.statusAligned}>
                {SITE_COPY.notFound.alignedStatus}
              </span>
            </span>
          </span>

          <span className={styles.sheetNumeral} aria-hidden="true">
            {SITE_COPY.notFound.code}
          </span>

          <span className={styles.sheetFooter}>
            <span className={styles.sheetRules} aria-hidden="true">
              <span className={styles.sheetRule} />
              <span
                className={`${styles.sheetRule} ${styles.sheetRuleShort}`}
              />
            </span>
            <span
              className={styles.sheetNote}
              aria-hidden={!aligned}
            >
              {SITE_COPY.notFound.alignedNote}
            </span>
          </span>
        </motion.button>
      </div>
    </div>
  );
}

export function NotFoundPageContent() {
  const pathname = usePathname();
  const displayPath =
    pathname && pathname !== "/" && pathname !== "/_not-found"
      ? pathname
      : null;

  return (
    <main className={`${styles.page} page`}>
      <section
        className={`${styles.section} layout-frame`}
        aria-labelledby="not-found-title"
      >
        <div className={styles.copy}>
          <p className={`${styles.code} page-stagger page-stagger-0`}>
            {SITE_COPY.notFound.code}
          </p>
          <h1
            id="not-found-title"
            className={`page-title ${styles.title} page-stagger page-stagger-0`}
          >
            {SITE_COPY.notFound.title}
          </h1>
          <p
            className={`page-subtitle ${styles.subtitle} page-stagger page-stagger-1`}
          >
            {SITE_COPY.notFound.subtitle}
          </p>

          {displayPath ? (
            <p className={`${styles.pathLine} page-stagger page-stagger-1`}>
              <span className="visually-hidden">Requested path: </span>
              <code className={styles.pathCode}>{displayPath}</code>
            </p>
          ) : null}

          <div className={`${styles.actions} page-stagger page-stagger-2`}>
            <Link href="/" className={styles.homeLink}>
              <span className={styles.homeLinkInner}>
                <ArrowLeft
                  className={styles.homeArrow}
                  size="1rem"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span className={styles.homeLinkLabel}>
                  {SITE_COPY.notFound.homeLink}
                </span>
              </span>
            </Link>

            <nav
              className={styles.suggestions}
              aria-label={SITE_COPY.notFound.suggestionsLabel}
            >
              <p className={styles.suggestionsLabel} aria-hidden="true">
                {SITE_COPY.notFound.suggestionsLabel}
              </p>
              <ul className={styles.suggestionList}>
                {SUGGESTED_ROUTES.map((route) => (
                  <li key={route.href} className={styles.suggestionItem}>
                    <Link href={route.href} className={styles.suggestionLink}>
                      <span className={styles.suggestionLinkInner}>
                        <span>{route.label}</span>
                        <ArrowUpRight
                          className={styles.suggestionArrow}
                          size="0.9375rem"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <MissingSheetEasterEgg />
      </section>
    </main>
  );
}
