"use client";

import { useId, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useSiteTheme } from "./theme-toggle";
import styles from "./project-paper-controls.module.css";

const fields = [
  { key: "storyInk", label: "Back-sheet ink", type: "color", variable: "--story-ink" },
  { key: "primaryInk", label: "Front-sheet ink", type: "color", variable: "--paper-ink" },
  { key: "mutedInk", label: "Secondary ink", type: "color", variable: "--paper-muted" },
  { key: "paper", label: "Backing paper", type: "color", variable: "--paper" },
  { key: "topTint", label: "Vellum upper tint", type: "color" },
  { key: "bottomTint", label: "Vellum lower tint", type: "color" },
  { key: "topOpacity", label: "Vellum upper opacity", type: "range", min: 0, max: 1, step: .01 },
  { key: "bottomOpacity", label: "Vellum lower opacity", type: "range", min: 0, max: 1, step: .01 },
  { key: "blur", label: "Backdrop blur", type: "range", min: 0, max: 4, step: .05, unit: "px", variable: "--paper-blur" },
  { key: "contrast", label: "Backdrop contrast", type: "range", min: .5, max: 1.5, step: .01, variable: "--paper-contrast" },
  { key: "grain", label: "Grain opacity", type: "range", min: 0, max: .5, step: .01, variable: "--paper-grain-opacity" },
  { key: "topFibers", label: "Front-sheet fibers", type: "range", min: 0, max: 1, step: .01, variable: "--paper-top-fibers" },
  { key: "bottomFibers", label: "Back-sheet fibers", type: "range", min: 0, max: 1, step: .01, variable: "--paper-bottom-fibers" },
] as const;

type Field = typeof fields[number];
type Values = Record<Field["key"], string>;

function tint(color: string, opacity: string) {
  const rgb = [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
  return `rgb(${rgb.join(" ")} / ${opacity})`;
}

export default function ProjectPaperControls({ targetRef, split }: {
  targetRef: RefObject<HTMLDivElement | null>;
  split: boolean;
}) {
  const id = useId();
  const theme = useSiteTheme();
  const [enhancedReadability, setEnhancedReadability] = useState(false);
  const dark = theme === "dark";
  const [overrides, setOverrides] = useState<Partial<Values>>({});
  const [motionScale, setMotionScale] = useState("1");
  const [exported, setExported] = useState("");
  const [status, setStatus] = useState("");
  const defaults: Values = {
    storyInk: dark ? "#dcc2af" : "#5c5852",
    primaryInk: dark ? "#e9ebe3" : "#23211e",
    mutedInk: dark ? "#bcc1b3" : "#4a4742",
    paper: dark ? "#2b2a27" : "#f4f1ea",
    topTint: dark ? "#2f2e2a" : "#fcfaf6",
    bottomTint: dark ? "#2b2a27" : "#f4f1eb",
    topOpacity: "0.45", bottomOpacity: "0.4",
    blur: split || !enhancedReadability ? "0.3" : "0", contrast: split || !enhancedReadability ? "0.96" : "1",
    grain: "0.14", topFibers: "0.35", bottomFibers: "1",
  };
  const values = { ...defaults, ...overrides };

  function update(field: Field, value: string) {
    const next = { ...values, [field.key]: value };
    const changed: Partial<Values> = { [field.key]: value };
    const style = targetRef.current?.style;
    if ("variable" in field) {
      style?.setProperty(field.variable, value + ("unit" in field ? field.unit : ""));
    } else {
      const side = field.key.startsWith("top") ? "top" : "bottom";
      style?.setProperty(`--vellum-${side}`, tint(next[`${side}Tint`], next[`${side}Opacity`]));
      changed[`${side}Tint`] = next[`${side}Tint`];
      changed[`${side}Opacity`] = next[`${side}Opacity`];
    }
    setOverrides(current => ({ ...current, ...changed }));
    setExported("");
    setStatus("");
  }

  function reset() {
    for (const field of fields) {
      if ("variable" in field) targetRef.current?.style.removeProperty(field.variable);
    }
    targetRef.current?.style.removeProperty("--vellum-top");
    targetRef.current?.style.removeProperty("--vellum-bottom");
    targetRef.current?.style.removeProperty("--paper-motion-scale");
    if (targetRef.current) delete targetRef.current.dataset.paperTreatment;
    setEnhancedReadability(false);
    setMotionScale("1");
    setOverrides({});
    setExported("");
    setStatus("Defaults restored.");
  }

  async function copy() {
    const json = JSON.stringify({ theme: dark ? "dark" : "light", layout: split ? "split" : "layered", paperStyle: enhancedReadability ? "enhanced" : "mosu", values }, null, 2);
    setExported(json);
    try {
      await navigator.clipboard.writeText(json);
      setStatus("Copied. Paste the values into chat to save them as defaults.");
    } catch {
      setStatus("Select and copy the values below.");
    }
  }

  return createPortal(
    <details className={styles.panel} data-dev-feature data-testid="project-paper-controls">
      <summary>Paper controls<span>{Object.keys(overrides).length || motionScale !== "1" ? "Custom" : enhancedReadability ? "Enhanced" : "Defaults"}</span></summary>
      <div className={styles.body}>
        <p>Live, temporary changes. Overlap the overview and design decision sheets to compare.</p>
        <label className={styles.toggle}>
          <input type="checkbox" checked={enhancedReadability} onChange={event => {
            const checked = event.currentTarget.checked;
            if (targetRef.current) {
              if (checked) targetRef.current.dataset.paperTreatment = "enhanced";
              else delete targetRef.current.dataset.paperTreatment;
            }
            setEnhancedReadability(checked);
            setExported("");
            setStatus("");
          }} />
          Enhanced stacked readability
        </label>
        <p>Reduce the vellum effects gradually as the sheets stack. Off uses the original MOSU paper values.</p>
        <div className={styles.field}>
          <label htmlFor={`${id}-speed`}>Animation speed</label>
          <select id={`${id}-speed`} value={motionScale} onChange={event => {
            const scale = event.currentTarget.value;
            targetRef.current?.style.setProperty("--paper-motion-scale", scale);
            setMotionScale(scale);
          }}>
            <option value="1">Normal · 0.6 seconds</option>
            <option value="5">Slow · 3 seconds</option>
            <option value="10">Very slow · 6 seconds</option>
          </select>
        </div>
        <p>Choose a speed, then click the paper button to stack or separate. Reduced-motion settings still apply.</p>
        {fields.map(field => (
          <div className={styles.field} key={field.key}>
            <div className={styles.fieldHeader}>
              <label htmlFor={`${id}-${field.key}`}>{field.label}</label>
              <output htmlFor={`${id}-${field.key}`}>{values[field.key]}{"unit" in field ? ` ${field.unit}` : ""}</output>
            </div>
            <input
              id={`${id}-${field.key}`}
              type={field.type}
              {...("min" in field ? { min: field.min, max: field.max, step: field.step } : {})}
              value={values[field.key]}
              onChange={event => update(field, event.currentTarget.value)}
            />
          </div>
        ))}
        <div className={styles.actions}>
          <button type="button" onClick={reset}>Reset defaults</button>
          <button type="button" onClick={copy}>Copy values</button>
        </div>
        <p role="status">{status}</p>
        {exported ? <textarea aria-label="Paper values JSON" readOnly value={exported} onFocus={event => event.currentTarget.select()} /> : null}
      </div>
    </details>,
    document.body,
  );
}
