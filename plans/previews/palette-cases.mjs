export const palettes = [
  { id: "cobalt", name: "Ink + cobalt", light: ["#244bff", "#c94b22", "#244bff", "#244bff"], dark: ["#8aa7ff", "#ff9a68", "#8aa7ff", "#8aa7ff"] },
  { id: "orange", name: "Ink + orange", light: ["#b7431d", "#b7431d", "#58534d", "#b7431d"], dark: ["#ffae7a", "#ffae7a", "#d2c5b7", "#ffae7a"] },
  { id: "vivid", name: "Vivid multicolor", light: ["#853eaa", "#b9452d", "#254acc", "#06705c"], dark: ["#d6a3ff", "#ffad91", "#94b2ff", "#77d9b7"] },
];

export function paletteCss(palette, theme) {
  const [design, interaction, code, ux] = palette[theme];
  const ink = theme === "dark" ? "#f2f2ef" : "#1b1b1a";
  const paper = theme === "dark" ? "#151514" : "#fbfbfa";
  return `
    html[data-theme] section[aria-label="A little about me"] {
      --intro-mint: color-mix(in srgb, ${ux} 11%, ${paper});
      --intro-lilac: color-mix(in srgb, ${design} 5%, ${paper});
      --intro-purple: ${design};
      --intro-blue: color-mix(in srgb, ${code} 5%, ${paper});
      --intro-ink-blue: ${code};
      --intro-peach: color-mix(in srgb, ${interaction} 5%, ${paper});
      --intro-terracotta: ${interaction};
    }
    [data-palette-phrase] { background: transparent !important; color: ${ink} !important; }
    [data-palette-phrase="UX and HCI"] { color: ${ux} !important; border-radius: 0 !important; border-bottom: 1px dotted ${ux} !important; }
    [data-palette-phrase="design"] { outline-color: ${design} !important; color: ${palette.id === "vivid" ? design : ink} !important; }
    [data-palette-phrase="frontend development"] { color: ${code} !important; border-radius: 0 !important; }
    [data-palette-phrase="interaction"] { color: ${palette.id === "vivid" ? interaction : ink} !important; background: linear-gradient(transparent 86%, color-mix(in srgb, ${interaction} 70%, transparent) 86%) !important; border-radius: 0 !important; }
    [class*="_typeSample"] { background: transparent !important; color: ${ink} !important; }
    [class*="_swatches"] i { background: ${design} !important; }
    [class*="_swatches"] i:nth-child(2) { background: ${code} !important; }
    [class*="_swatches"] i:nth-child(3) { background: ${interaction} !important; }
    [class*="_demoButton"] { color: ${theme === "dark" ? "#151514" : "#ffffff"} !important; }
    [class*="_demoButton"]::before { background: ${code} !important; border-color: ${code} !important; }
    [class*="_uxRing"] { stroke: ${ux} !important; }
    [class*="_uxTargetReady"] { fill: ${ux} !important; }
    [class*="_uxCheck"] { stroke: ${theme === "dark" ? "#151514" : "#ffffff"} !important; }
  `;
}
