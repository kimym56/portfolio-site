import { useId, type CSSProperties } from "react";
import styles from "./signature-logo.module.css";

const DRAW_DURATION = 4000;

// Centerlines follow the pen; the traced silhouette preserves the original pressure.
const strokes = [
  { d: "M344 334 C280 323 440 207 560 173 C660 141 637 194 592 255 L516 358 C455 459 631 342 812 162", duration: 540, delay: 100, width: 36 },
  { d: "M812 162 C722 326 588 539 450 618 C290 713 263 528 601 411 C700 365 786 327 815 328", duration: 620, delay: 640, width: 36 },
  { d: "M706 454 C740 370 844 238 892 211 C936 176 871 282 855 337 C835 414 909 322 957 283 C1015 232 1067 193 1095 187 C1120 172 1010 315 984 391 C953 482 1050 377 1078 348", duration: 620, delay: 1310, width: 40 },
  { d: "M1247 145 C1166 232 1124 289 1079 352 L1011 473 C997 500 991 527 996 540", duration: 260, delay: 1980, width: 30 },
  { d: "M1421 151 C1356 227 1190 301 1080 346 C1127 350 1186 445 1259 401 C1300 380 1327 343 1351 322", duration: 300, delay: 2290, width: 32 },
  { d: "M1351 322 C1308 369 1291 411 1351 377 L1441 316 C1460 300 1402 367 1407 378 C1416 378 1463 330 1492 325 C1520 313 1490 358 1495 367 C1505 368 1547 332 1567 328 C1587 317 1565 369 1604 365 C1650 367 1769 313 1858 325 C1904 330 1918 343 1904 352", duration: 430, delay: 2590, width: 34 },
  { d: "M1375 290 Q1374 277 1391 273", duration: 90, delay: 3050, width: 26 },
  { d: "M659 578 C695 530 1057 462 1217 444 S1612 412 1705 427", duration: 380, delay: 3190, width: 28 },
];

export function SignatureLogo({ animated = true }: { animated?: boolean }) {
  const maskId = useId();

  return (
    <svg
      className={styles.signature}
      data-animated={animated || undefined}
      style={{ animationDuration: `${DRAW_DURATION}ms` }}
      viewBox="310 124 1618 535"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="310" y="124" width="1618" height="535">
          {strokes.map(({ d, duration, delay, width }, index) => (
            <path
              key={index}
              className={styles.pen}
              d={d}
              pathLength="1"
              fill="none"
              stroke="white"
              strokeWidth={width}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                "--stroke-start": delay / DRAW_DURATION,
                "--stroke-duration": duration / DRAW_DURATION,
              } as CSSProperties}
            />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <use href="/images/brand/ymkim-signature.svg#signature" />
      </g>
    </svg>
  );
}
