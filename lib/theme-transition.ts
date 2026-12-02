type Point = { x: number; y: number };

export type ThemeMotionSettings = {
  duration: number;
  easing: string;
  playbackRate: number;
};

export const DEFAULT_THEME_MOTION: ThemeMotionSettings = {
  duration: 800,
  easing: "cubic-bezier(0.4, 0.14, 0.3, 1)",
  playbackRate: 1,
};

function arcPoint(start: Point, control: Point, end: Point, progress: number): Point {
  const remaining = 1 - progress;
  return {
    x: remaining * remaining * start.x + 2 * remaining * progress * control.x + progress * progress * end.x,
    y: remaining * remaining * start.y + 2 * remaining * progress * control.y + progress * progress * end.y,
  };
}

export function animateThemeOrbit(transition: ViewTransition, theme: "light" | "dark", trigger: DOMRect, settings = DEFAULT_THEME_MOTION) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const anchor = { x: trigger.x + trigger.width / 2, y: trigger.y + trigger.height / 2 };
  const horizon = height + 24;
  const sunset = theme === "dark";
  const daylight: Keyframe[] = [];
  const sunPath: Point[] = [];
  const distances = [0];
  const setting: Keyframe[] = [];
  const rising: Keyframe[] = [];

  // Sample each arc once; the browser interpolates the snapshots without a JS frame loop.
  for (let index = 0; index <= 24; index++) {
    const progress = index / 24;
    const outgoing = arcPoint(anchor, { x: width * 0.45, y: Math.min(anchor.y, height * 0.15) }, { x: -24, y: horizon }, progress);
    const incoming = arcPoint({ x: width + 24, y: horizon }, { x: anchor.x, y: Math.min(anchor.y, height * 0.25) }, anchor, progress);
    const sun = sunset ? outgoing : incoming;
    sunPath.push(sun);
    if (index > 0) {
      const previous = sunPath[index - 1];
      distances.push(distances[index - 1] + Math.hypot(sun.x - previous.x, sun.y - previous.y));
    }
    setting.push({
      offset: progress,
      transform: `translate(${outgoing.x - anchor.x}px, ${outgoing.y - anchor.y}px)`,
      opacity: 1,
    });
    rising.push({
      offset: progress,
      transform: `translate(${incoming.x - anchor.x}px, ${incoming.y - anchor.y}px)`,
      opacity: Math.min(1, progress * 3),
    });
  }

  const pathLength = distances.at(-1)!;
  const coverage = Math.hypot(Math.max(anchor.x, width - anchor.x), Math.max(anchor.y, height - anchor.y)) + 36;
  const extraRadius = Math.max(0, coverage - pathLength);
  sunPath.forEach((sun, index) => {
    const progress = index / (sunPath.length - 1);
    // Nested masks: the radius changes at least as far as the center travels,
    // so an area cannot turn dark and then become light again during sunset.
    const radius = sunset
      ? pathLength - distances[index] + extraRadius * (1 - progress)
      : distances[index] + extraRadius * progress;
    daylight.push({
      offset: progress,
      maskPosition: `${sun.x - radius}px ${sun.y - radius}px`,
      maskSize: `${radius * 2}px ${radius * 2}px`,
      opacity: radius === 0 ? 0 : 1,
    });
  });

  const timing: KeyframeAnimationOptions = {
    duration: settings.duration,
    easing: settings.easing,
    fill: "both",
  };
  const root = document.documentElement;
  const animations = [
    root.animate(daylight, { ...timing, pseudoElement: `::view-transition-${sunset ? "old" : "new"}(root)` }),
    root.animate(setting, { ...timing, pseudoElement: `::view-transition-old(theme-${sunset ? "sun" : "moon"})` }),
    root.animate(rising, { ...timing, pseudoElement: `::view-transition-new(theme-${sunset ? "moon" : "sun"})` }),
  ];
  animations.forEach(animation => { animation.playbackRate = settings.playbackRate; });
  // Filled WAAPI effects otherwise attach to the next transition's same-named snapshots.
  const cleanup = () => animations.forEach(animation => animation.cancel());
  void transition.finished.then(cleanup, cleanup);
}
