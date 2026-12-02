"use client";

import { useReducedMotion } from "framer-motion";
import Image from "next/image";
import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSiteTheme } from "@/components/theme-toggle";
import type { ProjectMediaItem } from "@/lib/projects";
import styles from "./project-detail.module.css";

interface ProjectImageLightboxProps {
  image: Extract<ProjectMediaItem, { type: "image" }>;
  shouldReduceMotion: boolean;
  onClose: () => void;
}

export function ProjectImageLightbox({ image, shouldReduceMotion, onClose }: ProjectImageLightboxProps) {
  const theme = useSiteTheme();
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = shouldReduceMotion || Boolean(prefersReducedMotion);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const lightboxCloseButtonRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);
  const [closing, setClosing] = useState(false);
  const closeRequestedRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const requestClose = useCallback(() => {
    if (closeRequestedRef.current) return;
    closeRequestedRef.current = true;
    if (reducedMotionRef.current) {
      onClose();
      return;
    }
    setClosing(true);
    // Finish dismissal even when the browser throttles animation frames.
    closeTimerRef.current = setTimeout(onClose, 180);
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    previouslyFocusedElementRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lightboxCloseButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        requestClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusableElements = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("disabled"));

      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

      if (event.shiftKey) {
        if (activeElement === firstElement || !dialogRef.current.contains(activeElement)) {
          event.preventDefault();
          lastElement.focus();
        }
        return;
      }

      if (activeElement === lastElement || !dialogRef.current.contains(activeElement)) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedElementRef.current?.focus();
    };
  }, [requestClose]);

  return (
    <div
      data-closing={closing}
      data-reduced-motion={reducedMotion}
      className={styles.lightbox}
      role="dialog"
      aria-modal="true"
      aria-label="Expanded project image"
      ref={dialogRef}
      onClick={requestClose}
    >
      <div
        className={styles.lightboxContent}
        data-preview-visual
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={lightboxCloseButtonRef}
          type="button"
          className={styles.lightboxCloseButton}
          aria-label="Close image preview"
          onClick={requestClose}
        >
          <X aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
        <Image
          className={styles.lightboxImage}
          src={theme === "light" && image.lightSrc ? image.lightSrc : image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="90vw"
          style={{
            width: `min(90vw, 76rem, calc((100dvh - 2rem) * ${image.width / image.height}))`,
          }}
        />
      </div>
    </div>
  );
}
