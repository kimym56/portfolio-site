/* global HL, hairline */
// Two sampled signals aligned on a common time axis; illustrative, not participant data.
const { Cam, fit, proj, facing, rings, prism, solid, put, mk, open, poly,
  circ, ringAt, spring, stepS, register, pointer, clamp, disposer } = HL;
function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, .5, 1.7);
  fit(C, [[-85, -35, 0], [85, -35, 48], [-85, 44, 0], [85, 44, 48]], 200, 167);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const times = Array.from({ length: 27 }, (_, i) => -74 + i * 148 / 26);
  const signal = x => 9 * Math.sin(x * .048) + 4 * Math.sin(x * .14 + .8);
  const plates = [{ y: -22, z: 38 }, { y: 22, z: 2 }];
  const traces = [], markers = [];
  for (const [index, p] of plates.entries()) {
    const body = rings(-86, p.y - 19, 86, p.y + 19, 6, 1.3);
    put(solid(g), prism(P, front, ...body, p.z - 3, p.z));
    for (let i = 0; i < 9; i++) {
      const x = -72 + i * 18;
      mk("path", { d: open([P(x, p.y + 13, p.z + .4), P(x, p.y + 16, p.z + .4)]), class: "lo nf" }, g);
    }
    traces.push(mk("path", { class: index === 0 ? "sil dash nf" : "sil nf" }, g));
    markers.push(mk("path", { class: index === 0 ? "hi nf" : "dot" }, g));
  }
  const link = mk("path", { class: "lo dash nf" }, g);
  const cursor = mk("path", { class: "hi nf" }, g);
  const sample = spring(8), offset = spring(20);
  let lag = value, drawn = "";
  function draw() {
    const key = [sample.x, offset.x].join(); if (key === drawn) return; drawn = key;
    const x = sample.x;
    const points = [];
    plates.forEach((p, i) => {
      const shift = i === 0 ? offset.x : 0;
      traces[i].setAttribute("d", open(times.map(t => P(t, p.y + signal(t - shift), p.z + .7))));
      const q = [x, p.y + signal(x - shift), p.z + 1]; points.push(P(...q));
      const dot = circ(i === 0 ? 3.2 : 1.5, 48).map(r => ({ ...r, u: r.u + q[0], v: r.v + q[1] }));
      markers[i].setAttribute("d", poly(ringAt(P, dot, q[2])));
    });
    link.setAttribute("d", open(points));
    cursor.setAttribute("d", open([P(x, -40, 39), P(x, -5, 39)]) + open([P(x, 4, 3), P(x, 40, 3)]));
  }
  const B = register(stage, dt => { const a = stepS(sample, dt), b = stepS(offset, dt); draw(); return a || b; });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: p => { sample.t = clamp((p[0] - 200) * .7, -65, 65); offset.t = 0; read.textContent = "shared timestamp"; B.wake(); },
    leave: () => { sample.t = 8; offset.t = lag; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren()); read.textContent = "rest"; B.wake();
  return { set: v => { lag = v; offset.t = v; B.wake(); }, destroy: bag.dispose };
}
hairline({ name: "alignment", means: "Gaze and cursor samples align in time, then a shared timestamp scans both signals.",
  rules: [1, 3, 5, 7, 9], range: [8, 20, 32], tour: [[140, 140], [250, 165], [285, 180], null], mount });
