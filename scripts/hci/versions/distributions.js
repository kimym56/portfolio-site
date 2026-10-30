/* global HL, hairline */
// Inspired by the poster's x/y aim-point histograms. Curves are schematic, not measured results.
const { Cam, fit, proj, facing, rings, prism, solid, put, mk, open,
  spring, stepS, register, pointer, clamp, disposer } = HL;
function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, .5, 1.85);
  fit(C, [[-90, -17, -4], [90, -17, 82], [-90, 44, -4], [90, 44, 82]], 200, 172);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const charts = [{ y: -25, bias: -7, spread: 15 }, { y: 32, bias: 5, spread: 19 }];
  const curves = [], bins = 34;
  for (const chart of charts) {
    const plate = rings(-88, chart.y - 11, 88, chart.y + 11, 5, 1.2);
    put(solid(g), prism(P, front, ...plate, -4, 0));
    // The histograms stand on the plate as wire plots, echoing the actual poster.
    mk("path", { d: open([P(-74, chart.y, 0), P(-74, chart.y, 67)]) + open([P(-74, chart.y, 0), P(75, chart.y, 0)]), class: "lo nf" }, g);
    for (let i = 0; i < 7; i++) {
      const x = -66 + i * 22;
      mk("path", { d: open([P(x, chart.y, 0), P(x, chart.y + 3, 0)]), class: "lo nf" }, g);
    }
    mk("path", { d: open([P(0, chart.y, 0), P(0, chart.y, 67)]), class: "lo dash nf" }, g);
    const path = (mean, spread, y, scale) => {
      const pts = [];
      for (let i = 0; i < bins; i++) {
        const x = -70 + i * 140 / bins, next = x + 140 / bins;
        const h = scale * Math.exp(-.5 * ((x - mean) / spread) ** 2);
        pts.push(P(x, y, h), P(next, y, h));
      }
      return open(pts);
    };
    const human = mk("path", { d: path(chart.bias, chart.spread, chart.y, 53), class: "sil dash nf" }, g);
    const model = mk("path", { class: "hi nf" }, g);
    curves.push({ human, model, chart, path });
  }
  const match = spring(.2); let strength = value, drawn = NaN;
  function draw() {
    if (drawn === match.x) return; drawn = match.x;
    const t = clamp(match.x, 0, 1);
    for (const { model, chart, path } of curves) {
      const mean = chart.bias + (1 - t) * strength;
      const spread = chart.spread * (1.7 - .65 * t);
      model.setAttribute("d", path(mean, spread, chart.y - .7, 53 / (1.7 - .65 * t)));
    }
  }
  const B = register(stage, dt => { const moving = stepS(match, dt); draw(); return moving; });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: p => { match.t = clamp((p[0] - 90) / 220, .05, 1); read.textContent = "human · model"; B.wake(); },
    leave: () => { match.t = .2; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren()); read.textContent = "rest"; B.wake();
  return { set: v => { strength = v; drawn = NaN; B.wake(); }, destroy: bag.dispose };
}
hairline({ name: "distributions", means: "Human and simulated aim-point distributions are compared on the x and y axes.",
  rules: [1, 3, 5, 7, 9], range: [8, 16, 24], tour: [[110, 160], [220, 160], [310, 160], null], mount });
