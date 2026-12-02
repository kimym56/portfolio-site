/* global HL, hairline */
// Spatial shapes redrawn from the P-CEM demo at 6:00, not raw participant logs.
// The reveal is illustrative: it does not recover the original temporal samples.
const LAYOUT = "comparison";
const { Cam, fit, proj, facing, rings, prism, solid, put, mk, open, poly,
  circ, ringAt, spring, stepS, register, pointer, clamp, disposer } = HL;

function mount({ stage, svg, read }) {
  const bag = disposer();
  // In the video green is cursor and purple is gaze. The report's stills swap these colors.
  const traces = {
    human: {
      cursor: [[-65,2],[-61,3],[-50,0],[-35,-6],[-20,-14],[-5,-23],[10,-31],[26,-39],[32,-42]],
      gaze: [[-65,2],[-49,-1],[-31,-7],[-11,-15],[5,-21],[15,-25],[18,-33],[22,-38],[24,-37]],
      target: [[-5,-41],[26,-46]],
    },
    model: {
      cursor: [[-65,2],[-42,-11],[-20,-23],[3,-35],[21,-41],[36,-45],[48,-47],[42,-48],[53,-51],[64,-52]],
      gaze: [[-68,4],[-47,-8],[-21,-23],[8,-36],[30,-44],[48,-48],[64,-52]],
      target: [[-5,-42],[67,-53]],
    },
  };
  const C = Cam(45, .5, 1.55);
  fit(C, [[-90,-75,-4],[90,-75,8],[-90,40,-4],[90,40,8]], 200, 177);
  const iso = proj(C), front = facing(C), scenes = [];
  const kinds = LAYOUT === "comparison" ? ["human", "model"] : ["model"];
  for (const [index, kind] of kinds.entries()) {
    const g = mk("g", { "data-trace": kind }, svg);
    const Q = LAYOUT === "isometric" ? iso : (x,y,z) => [200 + x * 1.65, (LAYOUT === "comparison" ? 121 + index * 147 : 187) + y * 1.2 - z];
    if (LAYOUT === "isometric") {
      put(solid(g), prism(Q, front, ...rings(-90,-75,90,40,6,1.2), -4, 0));
    } else {
      const r = rings(-90,-75,90,40,5,1)[0];
      mk("path", { d: poly(ringAt(Q,r,0)), class: "lo nf" },g);
    }
    const targetTrail = mk("path", { class: "sil nf" }, g);
    const cursorTrail = mk("path", { class: "nf", "data-signal": "cursor" }, g);
    const gazeTrail = mk("path", { class: "nf", "data-signal": "gaze" }, g);
    const target = mk("path", { class: "dot", "data-marker": "target" }, g);
    const cursorDot = mk("path", { class: "nf", "data-signal": "cursor" }, g);
    const gazeDot = mk("path", { class: "nf", "data-signal": "gaze" }, g);
    scenes.push({ Q, data: traces[kind], targetTrail, cursorTrail, gazeTrail, target, cursorDot, gazeDot });
  }
  if (LAYOUT === "comparison") mk("path", { d: open([[50,164],[350,164]]), class: "lo nf" }, svg);
  const phase = spring(1); let drawn = NaN;
  // Reveal along the redrawn spatial polyline; no inferred measurement times.
  function portion(points,t) {
    const lengths = points.map((p,i) => i ? Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]) : 0);
    let remaining = lengths.reduce((a,b) => a+b,0) * t;
    const result = [points[0]];
    for (let i=1;i<points.length;i++) {
      if (remaining >= lengths[i]) { result.push(points[i]); remaining-=lengths[i]; continue; }
      const a=points[i-1], b=points[i], k=remaining/lengths[i];
      result.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]); break;
    }
    return result;
  }
  function disk(Q,point,r,z) {
    if (LAYOUT!=="isometric") {
      const center=Q(...point,z);
      return poly(circ(r*1.4,64).map(p => [center[0]+p.u,center[1]+p.v]));
    }
    const ring=circ(r,64).map(p => ({...p,u:p.u+point[0],v:p.v+point[1]}));
    return poly(ringAt(Q,ring,z));
  }
  function draw() {
    if (drawn===phase.x) return; drawn=phase.x;
    const t=clamp(phase.x,0,1);
    for (const s of scenes) {
      const a=portion(s.data.cursor,t), b=portion(s.data.gaze,t), c=portion(s.data.target,t);
      s.targetTrail.setAttribute("d",open(c.map(p => s.Q(...p,1))));
      s.cursorTrail.setAttribute("d",open(a.map(p => s.Q(...p,1.2))));
      s.gazeTrail.setAttribute("d",open(b.map(p => s.Q(...p,1.5))));
      s.target.setAttribute("d",disk(s.Q,c.at(-1),7,2));
      s.cursorDot.setAttribute("d",disk(s.Q,a.at(-1),1.7,2.5));
      s.gazeDot.setAttribute("d",disk(s.Q,b.at(-1),2.5,2.8));
    }
  }
  const B=register(stage,dt => { const moving=stepS(phase,dt); draw(); return moving; });
  bag.add(B.unregister);
  bag.add(pointer(stage,{
    move: p => { phase.t=clamp((p[0]-60)/280,0,1); read.textContent="target · cursor · gaze"; B.wake(); },
    leave: () => { phase.t=1; read.textContent="rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren()); read.textContent="rest"; B.wake();
  return { set: () => {}, destroy:bag.dispose };
}
hairline({ name:"gaze-pointing", means:"A spatial redraw of the P-CEM demo: moving target, cursor trajectory and gaze trajectory.",
  rules:[1,3,5,7,9], range:[0,0.5,1], tour:[[60,160],[180,160],[340,160],null], mount });
