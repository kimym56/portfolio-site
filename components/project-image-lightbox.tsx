"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef } from "react";
import type { ProjectMediaItem } from "@/lib/projects";
import styles from "./project-detail.module.css";

interface ProjectImageLightboxProps {
  image: Extract<ProjectMediaItem, { type: "image" }>;
  shouldReduceMotion: boolean;
  onClose: () => void;
}

const MotionImage = motion.create(Image);

const LIGHTBOX_EASE = [0.25, 1, 0.5, 1] as const;

export function ProjectImageLightbox({ image, shouldReduceMotion, onClose }: ProjectImageLightboxProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = shouldReduceMotion || Boolean(prefersReducedMotion);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const lightboxCloseButtonRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);
  const enterTransition = { duration: reducedMotion ? 0 : 0.28, ease: LIGHTBOX_EASE };
  const exitTransition = { duration: reducedMotion ? 0 : 0.18, ease: LIGHTBOX_EASE };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    previouslyFocusedElementRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lightboxCloseButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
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
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedElementRef.current?.focus();
    };
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: reducedMotion ? 1 : 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: reducedMotion ? 1 : 0, transition: exitTransition }}
      transition={enterTransition}
      className={styles.lightbox}
      role="dialog"
      aria-modal="true"
      aria-label="Expanded project image"
      ref={dialogRef}
      onClick={onClose}
    >
      <div
        className={styles.lightboxContent}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={lightboxCloseButtonRef}
          type="button"
          className={styles.lightboxCloseButton}
          aria-label="Close image preview"
          onClick={onClose}
        >
          Close
        </button>
        <MotionImage
          initial={{ transform: reducedMotion ? "scale(1)" : "scale(0.95)" }}
          animate={{ transform: "scale(1)" }}
          exit={{ transform: reducedMotion ? "scale(1)" : "scale(0.95)", transition: exitTransition }}
          transition={enterTransition}
          style={{ transformOrigin: "50% 50%" }}
          className={`${styles.lightboxImage} ${
            image.width && image.height && image.height > image.width
              ? styles.lightboxImagePortrait
              : ""
          }`}
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="90vw"
        />
      </div>
    </motion.div>
  );
}
