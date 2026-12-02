// Review-only: bundles the real hero component with matched reference glyphs.
import React, { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useReducedMotion } from "framer-motion";
import { RotatingRole } from "../../../components/rotating-role";

const slots = [290,362,406,471,510,553,575,649,714,779,805,870,932,955,1016,1084];
const glyphIndexes = [0,1,2,3,4,6,7,8,9,10,11,12,13,14];

function Specimen() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reducedMotion = useReducedMotion() ?? true;
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const labels = stage.current!.querySelectorAll('[data-testid="rotating-role"], [data-testid="rotating-role-outgoing"]');
    for (const label of labels) {
      label.querySelectorAll<HTMLElement>("[data-role-char]").forEach((glyph, i) => {
        const slotIndex = glyphIndexes[i];
        const slot = glyph.parentElement!;
        Object.assign(slot.style, { position: "absolute", left: `${slots[slotIndex]}px`, top: "250px", width: `${slots[slotIndex+1]-slots[slotIndex]}px`, height: "210px" });
        Object.assign(glyph.style, { width: "100%", height: "210px", backgroundImage: `url(glyphs/${slotIndex}.png)`, backgroundSize: "100% 100%", transformOrigin: "50% 104px -0.3em" });
      });
    }
  }, [index, reducedMotion]);
  const swap = () => { setPlaying(true); setIndex(previous => 1 - previous); };
  useLayoutEffect(() => {
    Object.assign(window, { motionSpecimen: { swap } });
  });
  return <>
    <div className="controls"><button onClick={swap} disabled={playing || reducedMotion}>Replay Motion component</button><span>{reducedMotion ? "Reduced motion: static" : playing ? "Playing" : "Ready"}</span><a href="specimen.html">Open frame comparison</a></div>
    <div ref={stage} id="motion-stage" aria-label="Start Deploying">
      <RotatingRole prefix="" roles={["Start Deploying", "Start Deploying"]} activeIndex={index} reducedMotion={reducedMotion} onTransitionComplete={() => setPlaying(false)} />
    </div>
  </>;
}

createRoot(document.getElementById("root")!).render(<Specimen />);
