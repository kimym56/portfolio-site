import { CornerDownLeft, CornerDownRight } from "lucide-react";
import type { CSSProperties } from "react";
import styles from "./handwritten-note.module.css";

export function HandwrittenNote({ lines, arrow, align = "left", animate, compact = false }: {
  lines: readonly string[];
  arrow: "left" | "right";
  align?: "left" | "right";
  animate: boolean;
  compact?: boolean;
}) {
  let time = 0;
  const Arrow = arrow === "left" ? CornerDownLeft : CornerDownRight;
  const writtenLines: { letter: string; delay: number; duration: number }[][] = [];
  for (const line of lines) {
    const characters = [];
    for (const letter of line) {
      const duration = /[iltr]/i.test(letter) ? 45 : /[mw]/i.test(letter) ? 85 : 65;
      const delay = time;
      time += letter === " " ? 90 : duration;
      characters.push({ letter, delay, duration });
    }
    time += 100;
    writtenLines.push(characters);
  }

  return (
    <span className={styles.note} data-handwriting-animate={animate} data-align={align}
      data-compact={compact} aria-hidden="true">
      <span className={styles.text}>
        {writtenLines.map((characters, row) => (
          <span className={styles.line} key={row}>
            {characters.map(({ letter, delay, duration }, index) => (
              <span key={index} className={styles.letter}
                style={{ "--letter-delay": `${delay}ms`, "--letter-duration": `${duration}ms` } as CSSProperties}>{letter}</span>
            ))}
          </span>
        ))}
      </span>
      <Arrow className={styles.arrow} size={32} strokeWidth={1.25}
        style={{ "--arrow-delay": `${time}ms` } as CSSProperties} />
    </span>
  );
}
