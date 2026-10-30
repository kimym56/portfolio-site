/* global HL, hairline */
// Moving-target collection task, based on Capstone_MTA. Motion is schematic.
const { Cam, fit, proj, facing, rings, prism, solid, put, mk, open, poly,
  ringAt, circ, spring, stepS, register, pointer, clamp, disposer } = HL;
function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, .5, 1.65);
  fit(C, [[-78, -6, 122], [78, -6, 122], [-78, -6, 21], [78, -6, 21],
    [-30, 31, -5], [30, 31, -5], [-30, -12, -5], [30, -12, -5]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const base = rings(-30, -12, 30, 31, 7, 1.4);
  put(solid(g), prism(P, front, ...base, -5, -1));
  const stem = rings(-5, 3, 5, 12, 2, .8);
  put(solid(g), prism(P, front, ...stem, -1, 34));
  // A standing display, with one circular target and a separate pointing mark.
  const screenP = (x, y, z) => P(x, -z, 130 - y);
  const screen = rings(-78, 8, 78, 109, 6, 1.8);
  put(solid(g), prism(screenP, front, ...screen, 0, 5));
  const inset = rings(-70, 17, 70, 99, 3, .8);
  put(solid(g), prism(screenP, front, ...inset, 5, 5.5));
  const Q = (x, y) => screenP(x, y, 6);
  mk("path", { d: open([Q(-69, 28), Q(69, 28)]), class: "lo nf" }, g);
  for (let i = 0; i < 3; i++) {
    const dot = circ(1, 24).map(q => ({ ...q, u: q.u - 62 + i * 5, v: q.v + 22 }));
    mk("path", { d: poly(ringAt(screenP, dot, 6)), class: "lo" }, g);
  }
  const trail = mk("path", { class: "sil nf" }, g);
  const aim = mk("path", { class: "hi nf" }, g);
  const click = mk("path", { class: "lo dash nf" }, g);
  const mark = mk("path", { class: "sil nf" }, g);
  const tx = spring(28), ty = spring(53), cx = spring(-37), cy = spring(81);
  const records = mk("g", {}, g);
  const samples = Array.from({ length: 10 }, (_, i) => {
    const dot = circ(1.4, 24).map(q => ({ ...q, u: q.u - 54 + i * 12, v: q.v + 92 }));
    return mk("path", { d: poly(ringAt(screenP, dot, 6)), class: i < 4 ? "sil" : "lo" }, records);
  });
  let over = false, radius = value, drawn = "";
  function draw() {
    const key = [tx.x, ty.x, cx.x, cy.x, radius].join();
    if (key === drawn) return;
    drawn = key;
    const circle = r => circ(r, 64).map(q => ({ ...q, u: q.u + tx.x, v: q.v + ty.x }));
    aim.setAttribute("d", poly(ringAt(screenP, circle(radius), 6)));
    click.setAttribute("d", poly(ringAt(screenP, circle(radius + 5), 6)));
    const x = cx.x, y = cy.x;
    mark.setAttribute("d", open([Q(x - 4, y), Q(x + 4, y)]) + open([Q(x, y - 4), Q(x, y + 4)]));
    trail.setAttribute("d", open([Q(-49, 78), Q(-35, 73), Q(-28, 77), Q(-12, 62), Q(x, y)]));
    const captured = over && Math.hypot(x - tx.x, y - ty.x) < 7;
    samples.forEach((node, i) => node.setAttribute("class", i < (captured ? 8 : 4) ? "sil" : "lo"));
  }
  const B = register(stage, dt => {
    let moving = false;
    for (const s of [tx, ty, cx, cy]) if (stepS(s, dt)) moving = true;
    draw(); return moving;
  });
  bag.add(B.unregister);
  // Fixed viewBox coordinates drive a bounded target; the real task also varied target size and speed.
  bag.add(pointer(stage, {
    move: p => {
      over = true;
      tx.t = clamp((p[0] - 200) * .65, -42, 42); ty.t = clamp((p[1] - 90) * .45, 43, 72);
      cx.t = tx.t - 3; cy.t = ty.t + 3; read.textContent = "point · click · sample"; B.wake();
    },
    leave: () => { over = false; tx.t = 28; ty.t = 53; cx.t = -37; cy.t = 81; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren()); read.textContent = "rest"; B.wake();
  return { set: v => { radius = v; B.wake(); }, destroy: bag.dispose };
}
hairline({ name: "experiment", means: "A moving target, pointing trace and click samples from a browser-based experiment.",
  rules: [1, 3, 5, 7, 9], range: [5, 8, 12], tour: [[145, 135], [250, 170], [210, 115], null], mount });
