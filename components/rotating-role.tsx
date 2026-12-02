"use client";

import { AnimatePresence, domAnimation, LazyMotion, m, useIsPresent } from "framer-motion";
import { Fragment, useLayoutEffect, useRef } from "react";
import styles from "./rotating-role.module.css";

interface RotatingRoleProps {
  prefix: string;
  roles: string[];
  activeIndex: number;
  reducedMotion: boolean;
  onTransitionComplete: (index: number) => void;
}

// Native reference frames show ~50ms between character slots, including spaces.
const CHAR_STAGGER_S = 0.05;

interface RoleItemProps {
  role: string;
  onVisibleComplete?: () => void;
}

function RoleItem({ role, onVisibleComplete }: RoleItemProps) {
  const isPresent = useIsPresent();
  const words = role.split(" ");
  let totalChars = 0;
  const wordsWithChars = words.map((word, wordIndex) => {
    const chars = word.split("").map(char => ({
      char,
      charIndex: totalChars++,
    }));
    if (wordIndex < words.length - 1) {
      totalChars++; // Count word gap in stagger timeline for natural cadence
    }
    return { word, chars };
  });
  const lastCharIndex = totalChars - 1;

  return (
    <m.span
      className={styles.role}
      data-testid={isPresent ? "rotating-role" : "rotating-role-outgoing"}
      aria-label={isPresent ? role : undefined}
      aria-hidden={isPresent ? undefined : true}
      initial="enter"
      animate="visible"
      exit="exit"
      onAnimationComplete={definition => {
        if (definition === "visible" && totalChars === 0 && isPresent) onVisibleComplete?.();
      }}
      variants={{
        enter: { opacity: 1 },
        visible: { opacity: 1 },
        exit: { opacity: 1 },
      }}
    >
      {wordsWithChars.map(({ chars }, wordIndex) => (
        <Fragment key={wordIndex}>
          <span className={styles.word} data-role-word="">
            {chars.map(({ char, charIndex }) => {
              const isLast = charIndex === lastCharIndex;
              const delay = charIndex * CHAR_STAGGER_S;
              return (
                <span key={charIndex} className={styles.charSlot}>
                  <m.span
                    className={styles.char}
                    data-role-char=""
                    aria-hidden="true"
                    variants={{
                      enter: {
                        opacity: 0,
                        transform: "rotateX(-90deg)",
                        filter: "blur(0.13em)",
                      },
                      visible: {
                        opacity: 1,
                        transform: "rotateX(0deg)",
                        filter: "blur(0em)",
                        transition: {
                          // The reference's incoming face follows the outgoing rotation.
                          transform: { duration: 0.29, ease: [0.33, 0, 0.23, 1], delay: delay + 0.09 },
                          opacity: { duration: 0.34, ease: [0.33, 0, 0.27, 1], delay: delay + 0.1 },
                          filter: { duration: 0.32, ease: [0.35, 0, 0.2, 1], delay: delay + 0.09 },
                        },
                      },
                      exit: {
                        opacity: 0,
                        transform: "rotateX(90deg)",
                        filter: "blur(0.14em)",
                        transition: {
                          // Fitted separately: fading/softening precedes the edge-on pose.
                          transform: { duration: 0.32, ease: [0.13, 0, 0.42, 1], delay },
                          opacity: { duration: 0.29, ease: [0.25, 0, 0.26, 1], delay },
                          filter: { duration: 0.32, ease: [0.3, 0, 0.4, 1], delay },
                        },
                      },
                    }}
                    onAnimationComplete={definition => {
                      if (definition === "visible" && isLast && isPresent) {
                        onVisibleComplete?.();
                      }
                    }}
                  >
                    {char}
                  </m.span>
                </span>
              );
            })}
          </span>
          {wordIndex < wordsWithChars.length - 1 ? " " : null}
        </Fragment>
      ))}
    </m.span>
  );
}

export function RotatingRole({ prefix, roles, activeIndex, reducedMotion, onTransitionComplete }: RotatingRoleProps) {
  const roleIndex = roles.length === 0 ? 0 : ((activeIndex % roles.length) + roles.length) % roles.length;
  const completion = useRef({ index: roleIndex, enabled: false, visibleDone: false, exitDone: false, reported: false });
  useLayoutEffect(() => {
    completion.current = { index: roleIndex, enabled: !reducedMotion && roles.length > 0, visibleDone: false, exitDone: false, reported: false };
    return () => { completion.current.enabled = false; };
  }, [roleIndex, reducedMotion, roles.length]);

  function complete(part: "visibleDone" | "exitDone") {
    const current = completion.current;
    if (!current.enabled || current.index !== roleIndex || current.reported) return;
    current[part] = true;
    // A shorter incoming label can settle before the outgoing letter tail.
    if (current.visibleDone && current.exitDone) {
      current.reported = true;
      onTransitionComplete(roleIndex);
    }
  }

  if (roles.length === 0) return null;
  const roleWords = roles.map(role => role.split(" "));
  const currentRole = roles[roleIndex];

  return (
    <>
      <span>{prefix}</span>{" "}
      <span className={styles.roleStack} data-testid="rotating-role-stack">
        {roleWords.map((parts, index) => (
          <span key={index} className={`${styles.role} ${styles.sizer}`} aria-hidden="true">
            {parts.map((word, wordIndex) => (
              <Fragment key={wordIndex}>
                <span className={styles.word}>
                  {word.split("").map((char, charIndex) => (
                    <span key={charIndex} className={styles.charSlot}>
                      <span className={styles.char}>{char}</span>
                    </span>
                  ))}
                </span>
                {wordIndex < parts.length - 1 ? " " : null}
              </Fragment>
            ))}
          </span>
        ))}
        {reducedMotion ? (
          <span className={styles.role} data-testid="rotating-role">{roles[roleIndex]}</span>
        ) : (
          <LazyMotion features={domAnimation}>
            <AnimatePresence initial={false} onExitComplete={() => complete("exitDone")}>
              <RoleItem
                key={roleIndex}
                role={currentRole}
                onVisibleComplete={() => complete("visibleDone")}
              />
            </AnimatePresence>
          </LazyMotion>
        )}
      </span>
    </>
  );
}
