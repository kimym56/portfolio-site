/* global HL, hairline */
// Explain the human task before showing its traces. Illustrative motion, not a lab recording.
const { Cam, fit, proj, facing, rings, prism, solid, put, mk, poly, open, circ,
  fillet, spring, stepS, register, pointer, clamp, disposer } = HL;

function mount({ stage, svg, read }) {
  const bag = disposer(), C = Cam(45, .5, 1.23);
  fit(C, [[-90,-54,0],[112,-54,132],[-70,92,0],[-70,92,121],[112,45,0]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  function block(x0,y0,x1,y1,z0,z1,r=3) {
    const shape=solid(g);put(shape,prism(P,front,...rings(x0,y0,x1,y1,r,.8),z0,z1));return shape;
  }
  function path(points,cls="sil nf") {return mk("path",{d:open(points.map(p=>P(...p))),class:cls},g);}
  function capsule(a,b,r,cls="sil") {
    const A=P(...a),B=P(...b),angle=Math.atan2(B[1]-A[1],B[0]-A[0]);
    const points=[];
    for(let i=0;i<=20;i++){const t=angle-Math.PI/2+i*Math.PI/20;points.push([B[0]+r*Math.cos(t),B[1]+r*Math.sin(t)]);}
    for(let i=0;i<=20;i++){const t=angle+Math.PI/2+i*Math.PI/20;points.push([A[0]+r*Math.cos(t),A[1]+r*Math.sin(t)]);}
    return mk("path",{d:poly(points),class:cls},g);
  }
  // Screen: a display and stand, with one large, familiar target.
  block(25,-43,76,-17,46,48,5);
  block(48,-36,54,-29,48,70,1.5);
  const S=(x,y,z)=>P(55+x,-38-z,130-y);
  const screen=solid(g);put(screen,prism(S,front,...rings(-51,0,51,65,4,1),0,4));
  const glass=solid(g);put(glass,prism(S,front,...rings(-46,5,46,57,2,.7),4,4.5));
  mk("path",{d:open([S(-45,14,5),S(45,14,5)]),class:"lo nf"},g);
  for(let i=0;i<3;i++){
    const q=S(-39+i*5,10,5);mk("path",{d:poly(circ(.8,24).map(p=>[q[0]+p.u,q[1]+p.v])),class:"dot m"},g);
  }
  const screenMarks=mk("g",{},g);
  const cursorTrail=mk("path",{class:"nf","data-cursor":""},screenMarks);
  const targetRing=mk("path",{class:"hi nf","data-target":""},screenMarks);
  const targetCenter=mk("path",{class:"hi nf","data-target":""},screenMarks);
  const clickRing=mk("path",{class:"hi nf","data-click":""},screenMarks);
  const cursor=mk("path",{class:"hi","data-pointer":""},screenMarks);
  // Desk legs and desktop. The person and hand are in front of the working surface.
  for(const [x,y] of [[-77,-32],[99,-32],[-77,34],[99,34]])block(x,y,x+4,y+4,0,45,1);
  block(-85,-43,110,45,43,47,5);
  // Restore the monitor's feet above the desktop; its screen remains higher than the desk.
  block(25,-43,76,-17,47,49,5);
  const keyboard=block(-37,-13,9,4,47,49,3);
  keyboard.sil.classList.add("lo");
  for(let i=0;i<6;i++)path([[-32+i*6,-9,49.3],[-32+i*6,0,49.3]],"lo nf");
  path([[-32,-4,49.3],[4,-4,49.3]],"lo nf");
  const mouse=block(21,5,34,23,47,51,6);
  mouse.sil.classList.add("hi");
  path([[27.5,7,51.3],[27.5,14,51.3]],"lo nf");
  // Chair, shoes and bent legs make the seated person readable at thumbnail size.
  block(-65,42,-18,84,25,29,5);
  block(-62,77,-21,84,29,72,5);
  block(-45,58,-39,66,0,25,2);
  block(-66,48,-19,75,-3,1,5);
  capsule([-44,54,30],[-42,24,23],6);
  capsule([-42,24,23],[-34,19,4],5);
  capsule([-28,56,30],[-17,27,23],6);
  capsule([-17,27,23],[-8,23,4],5);
  capsule([-36,20,3],[-23,12,3],4);
  capsule([-10,24,3],[4,18,3],4);
  // Shirt silhouette, shoulders, neck, head. Face points toward the screen.
  const torso=[[-54,65,29],[-59,62,64],[-50,51,80],[-23,45,78],[-15,47,64],[-23,66,29]].map(p=>P(...p));
  mk("path",{d:poly(fillet(torso,torso.map(()=>5),5)),class:"sil"},g);
  capsule([-38,53,78],[-34,49,89],5);
  const head=P(-36,52,103), r=12;
  const headShape=circ(r,80).map(p=>[head[0]+p.u,head[1]+p.v*1.13]);
  mk("path",{d:poly(headShape),class:"sil"},g);
  // A small nose and visible eye identify the direction of attention.
  mk("path",{d:open([[head[0]+9,head[1]-2],[head[0]+14,head[1]+3],[head[0]+9,head[1]+5]]),class:"sil nf"},g);
  const eye=[head[0]+6,head[1]-2];
  mk("path",{d:poly(circ(1.15,24).map(p=>[eye[0]+p.u,eye[1]+p.v])),class:"dot"},g);
  mk("path",{d:open(headShape.slice(23,55)),class:"sil nf"},g);
  // Arms rest naturally on the desk; the right hand sits on the mouse.
  capsule([-49,50,74],[-43,25,56],5);
  capsule([-43,25,56],[-18,-2,51],4);
  capsule([-22,48,74],[3,34,57],5.3);
  capsule([3,34,57],[26,17,53],4.4);
  const hand=capsule([23,18,53],[29,11,53],4,"sil");
  const gaze=mk("path",{class:"dash nf","data-gaze":""},g);
  const clickFinger=path([[29,13,55],[31,10,53]],"hi nf");
  const progress=spring(.85);let drawn=NaN;
  function screenCircle(x,y,r){return poly(circ(r,64).map(p=>S(x+p.u,y+p.v,5.2)));}
  function draw(){
    if(drawn===progress.x)return;drawn=progress.x;
    const t=clamp(progress.x,0,1), move=clamp((t-.2)/.6,0,1), click=t>.83;
    const tx=20+6*t,ty=31-4*t,x=-28+(tx+28)*move,y=45+(ty-45)*move;
    targetRing.setAttribute("d",screenCircle(tx,ty,8));
    targetCenter.setAttribute("d",screenCircle(tx,ty,3));
    clickRing.setAttribute("d",click?screenCircle(tx,ty,12):"");
    cursorTrail.setAttribute("d",open([S(-28,45,5.3),S(-19,45,5.3),S(-11,40,5.3),S(x,y,5.3)]));
    // A familiar arrow cursor gives meaning to the tiny marks on the screen.
    const arrow=[[x,y],[x+1,y+9],[x+3.5,y+6.5],[x+6,y+10],[x+8,y+8.5],[x+5,y+5],[x+8.5,y+4]];
    cursor.setAttribute("d",poly(arrow.map(p=>S(...p,6))));
    const aim=S(tx,ty,6);gaze.setAttribute("d",open([eye,[eye[0]+12,eye[1]-2],aim]));
    hand.classList.toggle("hi",click);clickFinger.classList.toggle("hi",click);
    read.textContent=t<.2?"Look at the target":click?"Click the target":"Move the mouse";
  }
  const B=register(stage,dt=>{const moving=stepS(progress,dt);draw();return moving;});bag.add(B.unregister);
  bag.add(pointer(stage,{move:p=>{progress.t=clamp((p[0]-65)/270,0,1);B.wake();},leave:()=>{progress.t=.85;B.wake();}}));
  bag.add(()=>svg.replaceChildren());B.wake();
  return {set:()=>{},destroy:bag.dispose};
}
hairline({name:"person-clicking",means:"Studying how people see a target, move the mouse, and click — then modeling that behavior.",rules:[1,3,5,7,9],range:[0,.5,1],tour:[[70,160],[200,160],[335,160],null],mount});
