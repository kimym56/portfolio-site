/* global HL, hairline */
// A schematic of the lab's pointing task, not participant data.
const { Cam, fit, proj, facing, rings, prism, put, solid, mk, open, poly,
  ringAt, circ, flatDot, place, spring, stepS, pointer, unproj, clamp,
  register, disposer } = HL;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, .5, 1.7);
  fit(C, [[-78, -55, -8], [78, -55, 0], [78, 55, 14], [-78, 55, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [body, inset] = rings(-78, -55, 78, 55, 9, 2);
  put(solid(g), prism(P, front, body, inset, -8, 0));
  const [screen, screenInset] = rings(-69, -46, 69, 40, 5, 1);
  put(solid(g), prism(P, front, screen, screenInset, 0, .8));
  // A physical experiment display: inset surface, bezel, three status pips.
  for (let i = 0; i < 3; i++) {
    place(flatDot(g, C, .85, "dot off"), P(-4 + i * 4, 47, .5));
  }
  const targets = [[-43, -22], [36, -22], [36, 23], [-43, 23]];
  const paths = targets.map(([x, y]) => {
    const ring = circ(6, 64).map(q => ({ ...q, u: q.u + x, v: q.v + y }));
    return mk("path", { d: poly(ringAt(P, ring, 1)), class: "lo nf" }, g);
  });
  const gazeTrail = mk("path", { class: "lo dash nf" }, g);
  const cursorTrail = mk("path", { class: "sil nf" }, g);
  const gaze = mk("path", { class: "sil nf" }, g);
  const cursor = flatDot(g, C, 2, "dot m");
  const [tr, ti] = rings(-5, -5, 5, 5, 4.9, .8);
  const target = solid(g);
  target.sil.classList.add("hi");
  // Gaze lands first; the hand follows. Both are schematic spring responses.
  const gx = spring(-8), gy = spring(-10);
  const cx = spring(-32, { k: 45, c: 14 }), cy = spring(28, { k: 45, c: 14 });
  let over = null, selected = 1, lift = value, drawn = "";
  function draw() {
    const state = [gx.x, gy.x, cx.x, cy.x, selected, lift].join();
    if (state === drawn) return;
    drawn = state;
    const [x, y] = targets[selected];
    paths.forEach((path, i) => path.setAttribute("class", i === selected ? "sil nf" : "lo nf"));
    gazeTrail.setAttribute("d", open([P(-53, 30, 1.2), P(-24, 8, 1.2), P(gx.x, gy.x, 1.2)]));
    cursorTrail.setAttribute("d", open([P(-53, 30, 1.3), P(-34, 23, 1.3), P(cx.x, cy.x, 1.3)]));
    const eye = circ(4, 48).map(q => ({ ...q, u: q.u + gx.x, v: q.v + gy.x }));
    gaze.setAttribute("d", poly(ringAt(P, eye, 1.8)));
    place(cursor, P(cx.x, cy.x, 2));
    const shifted = ring => ring.map(q => ({ ...q, u: q.u + x, v: q.v + y }));
    put(target, prism(P, front, shifted(tr), shifted(ti), 1, lift));
  }
  const B = register(stage, dt => {
    let moving = false;
    for (const sp of [gx, gy, cx, cy]) if (stepS(sp, dt)) moving = true;
    draw();
    return moving;
  });
  bag.add(B.unregister);
  function retarget() {
    if (over) {
      const [x, y] = over;
      selected = targets.reduce((best, p, i) =>
        Math.hypot(p[0] - x, p[1] - y) < Math.hypot(targets[best][0] - x, targets[best][1] - y) ? i : best, 0);
      const [tx, ty] = targets[selected];
      gx.t = cx.t = tx; gy.t = cy.t = ty;
      read.textContent = `target ${selected + 1}`;
    } else {
      selected = 1; gx.t = -8; gy.t = -10; cx.t = -32; cy.t = 28;
      read.textContent = "rest";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: p => { const q = unproj(C, p[0], p[1], 1); over = [clamp(q[0], -65, 65), clamp(q[1], -42, 36)]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: v => { lift = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pointing",
  means: "Gaze and cursor converge on a target in a schematic point-and-click experiment.",
  rules: [1, 3, 5, 6, 7, 9], range: [2, 6, 12],
  tour: [[175, 122], [270, 169], [184, 196], null], mount,
});
