{
const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js');
const $ = s => document.querySelector(s);
const D2R = Math.PI/180, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
const EASE = {io:t=>t*t*(3-2*t), lin:t=>t, out:t=>1-(1-t)*(1-t), in:t=>t*t, snap:t=>1-Math.pow(1-t,4)};
const rng = s => () => { s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const TEST = /[?&]test/.test(location.search);

/* ---------- renderer ---------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, preserveDrawingBuffer:TEST});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const rig = new THREE.Group(); scene.add(rig);
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 4000); rig.add(camera);
const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x302820, 0.6); scene.add(hemi);

/* ---------- textures ---------- */
function ctex(w,h,draw,rep){ const c=document.createElement('canvas'); c.width=w;c.height=h; const g=c.getContext('2d'); draw(g,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1]);} return t; }
function noise(g,w,h,base,amt,seed){ const r=rng(seed); g.fillStyle=base; g.fillRect(0,0,w,h); for(let i=0;i<w*h/6;i++){ const v=r(); g.fillStyle=`rgba(${v<.5?0:255},${v<.5?0:255},${v<.5?0:255},${r()*amt})`; g.fillRect(r()*w,r()*h,1+r()*2,1+r()*2);} }
const T = {
  concrete: rep=>ctex(256,256,(g,w,h)=>{noise(g,w,h,'#7d7c78',.12,3); g.strokeStyle='rgba(0,0,0,.18)'; g.lineWidth=2; g.strokeRect(0,0,w,h);},rep),
  asphalt: rep=>ctex(256,256,(g,w,h)=>{noise(g,w,h,'#24262b',.18,7); const r=rng(9); for(let i=0;i<14;i++){g.fillStyle='rgba(120,140,170,.10)';g.beginPath();g.ellipse(r()*w,r()*h,10+r()*40,5+r()*14,0,0,7);g.fill();}},rep),
  brick: rep=>ctex(256,256,(g,w,h)=>{g.fillStyle='#3a3533';g.fillRect(0,0,w,h);const r=rng(4);for(let y=0;y<16;y++)for(let x=-1;x<8;x++){const ox=(y%2)*16;const c=90+r()*40|0;g.fillStyle=`rgb(${c+30},${c*.55|0},${c*.42|0})`;g.fillRect(x*32+ox+1,y*16+1,30,14);}},rep),
  wood: rep=>ctex(128,128,(g,w,h)=>{g.fillStyle='#8a6440';g.fillRect(0,0,w,h);g.strokeStyle='rgba(40,20,5,.35)';for(let i=0;i<8;i++){g.lineWidth=2;g.beginPath();g.moveTo(0,i*16+8);g.lineTo(w,i*16+8);g.stroke();}g.strokeStyle='rgba(30,15,0,.6)';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.stroke();},rep),
  windows: (base,lit,seed,rep)=>ctex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const r=rng(seed);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const on=r()<lit;g.fillStyle=on?`rgb(255,${190+r()*50|0},${110+r()*60|0})`:`rgba(20,28,40,.85)`;g.fillRect(x*32+7,y*32+6,18,20);}},rep),
  sky: stops=>{const t=ctex(4,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);stops.forEach(([o,c])=>gr.addColorStop(o,c));g.fillStyle=gr;g.fillRect(0,0,w,h);});return t;},
  fields: ()=>ctex(512,512,(g,w,h)=>{const r=rng(11);const cs=['#5f7a3a','#7a8a45','#a69a5a','#4e6b35','#8b7a4a','#6d8840'];for(let i=0;i<220;i++){g.fillStyle=cs[r()*cs.length|0];g.fillRect(r()*w,r()*h,20+r()*70,20+r()*70);}g.strokeStyle='rgba(60,60,50,.5)';g.lineWidth=2;for(let i=0;i<8;i++){g.beginPath();g.moveTo(0,r()*h);g.bezierCurveTo(w*.3,r()*h,w*.6,r()*h,w,r()*h);g.stroke();}},[6,6]),
  dot: ()=>{const t=ctex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});return t;}
};
const DOT = T.dot();
const M = (c,o={}) => new THREE.MeshStandardMaterial({color:c, roughness:o.r??.8, metalness:o.m??0, map:o.map||null, emissive:o.e??0x000000, emissiveIntensity:o.ei??1, transparent:!!o.op, opacity:o.op??1});
const MB = (c,o={}) => new THREE.MeshBasicMaterial({color:c, transparent:!!o.op||!!o.add, opacity:o.op??1, blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending, depthWrite:!o.add, map:o.map||null, side:o.side??THREE.FrontSide, fog:o.fog??true});
function box(w,h,d,mat,x=0,y=0,z=0,parent,shadow=true){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=true; if(parent)parent.add(m); return m; }
function skyDome(stops,parent,r=1800){ const m=new THREE.Mesh(new THREE.SphereGeometry(r,32,16),MB(0xffffff,{map:T.sky(stops),side:THREE.BackSide,fog:false})); parent.add(m); return m; }
function dirLight(parent,color,int,pos,target,size){ const l=new THREE.DirectionalLight(color,int); l.position.set(...pos); l.target.position.set(...target); l.castShadow=true; l.shadow.mapSize.set(2048,2048); const c=l.shadow.camera; c.left=-size;c.right=size;c.top=size;c.bottom=-size;c.near=.5;c.far=300; l.shadow.bias=-0.0004; l.shadow.normalBias=.02; parent.add(l,l.target); return l; }

/* ---------- mannequin ---------- */
const CH=['sx','sy','sz','hx','hy','lf','lo','lt','le','rf','ro','rt','re','Lf','Lo','Lt','Lk','Rf','Ro','Rt','Rk','bx','by','bz','dr'];
const CI=Object.fromEntries(CH.map((c,i)=>[c,i])); const NC=CH.length;
const P = o => { const a=new Float32Array(NC); for(const k in o) a[CI[k]]=o[k]; return a; };
const add = (base,o) => { const a=Float32Array.from(base); for(const k in o) a[CI[k]]+=o[k]; return a; };
const HIP=.95;
function capsule(r,len,mat){ const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,4,10),mat); m.castShadow=true; m.receiveShadow=true; return m; }
function makeMan(o){
  const shirt=M(o.shirt,{r:.7}), pants=M(o.pants,{r:.85}), skin=M(o.skin??0xc69774,{r:.6}), dark=M(0x15161a,{r:.4});
  const mover=new THREE.Group(), body=new THREE.Group(); mover.add(body); body.position.y=HIP;
  const pel=box(.32,.17,.2,pants,0,0,0,body);
  const spine=new THREE.Group(); spine.position.y=.08; body.add(spine);
  const ab=capsule(.12,.1,shirt); ab.position.y=.1; ab.scale.set(1.15,1,.85); spine.add(ab);
  const chest=new THREE.Group(); chest.position.y=.2; spine.add(chest);
  const ch=capsule(.15,.14,shirt); ch.position.y=.16; ch.scale.set(1.25,1,.78); ch.rotation.z=Math.PI/2*0; chest.add(ch);
  const neck=new THREE.Group(); neck.position.y=.34; chest.add(neck);
  const nk=capsule(.045,.05,skin); nk.position.y=.03; neck.add(nk);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.112,20,14),skin); head.position.y=.15; head.scale.set(.92,1.08,1); head.castShadow=true; neck.add(head);
  const band=new THREE.Mesh(new THREE.BoxGeometry(.17,.035,.06),dark); band.position.set(0,.17,.085); neck.add(band);
  if(o.hair!==false){ const hair=new THREE.Mesh(new THREE.SphereGeometry(.116,16,10,0,Math.PI*2,0,Math.PI*.45),M(o.hair??0x1a1410)); hair.position.y=.16; hair.scale.set(.95,1.05,1.02); neck.add(hair); }
  const J={mover,body,spine,chest,neck};
  for(const s of [1,-1]){ const L=s>0?'l':'r';
    const sh=new THREE.Group(); sh.position.set(.2*s,.26,0); chest.add(sh); const ua=capsule(.052,.2,shirt); ua.position.y=-.14; sh.add(ua);
    const el=new THREE.Group(); el.position.y=-.29; sh.add(el); const fa=capsule(.044,.18,o.sleeve===false?skin:shirt); fa.position.y=-.13; el.add(fa);
    const hand=new THREE.Group(); hand.position.y=-.29; el.add(hand); const hm=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),o.gloves?dark:skin); hm.scale.set(.85,1.1,.7); hm.castShadow=true; hand.add(hm);
    const hp=new THREE.Group(); hp.position.set(.1*s,-.05,0); body.add(hp); const th=capsule(.075,.3,pants); th.position.y=-.22; hp.add(th);
    const kn=new THREE.Group(); kn.position.y=-.45; hp.add(kn); const sn=capsule(.058,.32,pants); sn.position.y=-.22; kn.add(sn);
    const ft=box(.1,.07,.24,dark,0,-.455,.05,kn);
    J[L+'sh']=sh;J[L+'el']=el;J[L+'hand']=hand;J[L+'hip']=hp;J[L+'kn']=kn;
  }
  J.back=new THREE.Group(); J.back.position.set(0,.16,-.12); chest.add(J.back);
  J.set=a=>{
    body.position.y=HIP-a[24]; body.rotation.set(a[21]*D2R,a[22]*D2R,-a[23]*D2R,'YXZ');
    spine.rotation.set(a[0]*.5*D2R,a[1]*.5*D2R,-a[2]*.5*D2R,'YXZ'); chest.rotation.copy(spine.rotation);
    neck.rotation.set(a[3]*D2R,a[4]*D2R,0,'YXZ');
    J.lsh.rotation.set(-a[5]*D2R,-a[7]*D2R,a[6]*D2R,'YZX'); J.lel.rotation.x=-a[8]*D2R;
    J.rsh.rotation.set(-a[9]*D2R,a[11]*D2R,-a[10]*D2R,'YZX'); J.rel.rotation.x=-a[12]*D2R;
    J.lhip.rotation.set(-a[13]*D2R,-a[15]*D2R,a[14]*D2R,'YZX'); J.lkn.rotation.x=a[16]*D2R;
    J.rhip.rotation.set(-a[17]*D2R,a[19]*D2R,-a[18]*D2R,'YZX'); J.rkn.rotation.x=a[20]*D2R;
  };
  return J;
}

/* ---------- poses ---------- */
const PO={};
PO.stand=P({lo:8,ro:8,le:8,re:8});
PO.guard=P({sx:8,sy:-18,hy:14,hx:4,lf:40,lo:10,lt:15,le:120,rf:32,ro:12,rt:15,re:128,Lf:22,Lk:18,Rf:-18,Rk:22,dr:.07});
PO.jab=add(PO.guard,{lf:48,le:-116,lt:-5,sy:-17,hy:11});
PO.slip=add(PO.guard,{sz:22,sx:14,dr:.1,hy:8,Lk:15,Rk:15});
PO.hookW=add(PO.guard,{sy:-22,ro:25});
PO.hook=P({sx:10,sy:28,hy:-18,lf:40,lo:10,lt:15,le:120,rf:5,ro:80,rt:62,re:95,Lf:22,Lk:22,Rf:-12,Rk:12,dr:.08});
PO.body=P({sx:24,sy:24,hy:-16,hx:-10,lf:40,lo:10,lt:15,le:120,rf:62,ro:8,rt:8,re:25,Lf:38,Lk:52,Rf:2,Rk:45,dr:.22});
PO.upper=P({sx:-12,sy:26,hy:-16,lf:40,lo:10,lt:15,le:120,rf:58,ro:5,rt:5,re:100,Lf:20,Lk:10,Rf:-15,Rk:5,dr:.02});
PO.duck=P({sx:34,sy:-10,hx:-28,hy:8,lf:40,lo:10,lt:15,le:125,rf:35,ro:12,rt:15,re:128,Lf:72,Lk:112,Rf:40,Rk:100,dr:.42});
PO.kickW=add(PO.guard,{sy:-24,Rf:-22,Rk:30,bz:6});
PO.kick=P({sx:-6,sy:-15,hy:15,lf:30,lo:45,le:40,rf:10,ro:35,re:60,Ro:96,Rt:52,Rk:14,Lk:10,bz:34,dr:.02});
PO.kickF=P({sx:0,sy:-30,hy:30,lf:30,lo:45,le:40,rf:10,ro:30,re:60,Ro:92,Rt:115,Rk:25,Lk:15,bz:30,dr:.03});
PO.fkC=P({sx:-6,lf:35,lo:10,le:110,rf:30,ro:12,re:115,Rf:88,Rk:95,Lk:12,dr:.03});
PO.fk=P({sx:-20,hx:10,lf:30,lo:20,le:90,rf:15,ro:20,re:80,Rf:86,Rk:4,Lk:16,dr:.04});
PO.hitH=P({sx:-12,sy:25,hx:-30,hy:35,lf:25,lo:15,le:70,rf:15,ro:15,re:60,Lf:10,Lk:16,Rf:-15,Rk:22,dr:.05});
PO.hitB=P({sx:38,hx:15,lf:35,lt:20,le:110,rf:35,rt:20,re:110,Lf:30,Lk:42,Rf:10,Rk:42,dr:.17});
PO.hitBig=P({sx:-28,sy:10,hx:-50,lf:10,lo:40,le:35,rf:10,ro:35,re:35,Lf:-5,Rf:22,Rk:12,Lk:4,dr:0});
PO.recoil=P({sx:38,hx:24,lf:50,le:60,rf:50,re:60,Lf:40,Lk:50,Rf:-10,Rk:36,dr:.2});
PO.lean=P({sx:-6,bx:-4,hx:-6,lf:36,lo:4,lt:28,le:112,rf:30,ro:6,rt:20,re:116,Lf:4,Lk:5,Rf:26,Rk:68,dr:.02});
PO.peek=P({sx:14,sz:20,sy:38,hy:42,hx:-2,lf:62,lt:30,le:118,rf:66,rt:22,re:122,Lf:16,Lk:26,Rf:-4,Rk:24,dr:.1});
PO.tuck=P({sx:24,sz:-12,sy:-18,hy:-48,hx:26,lf:46,lt:30,le:136,rf:40,rt:25,re:136,Lf:42,Lk:72,Rf:22,Rk:72,dr:.3});
PO.aim=P({hx:2,sy:-6,hy:4,rf:88,rt:8,re:3,lf:80,lt:32,le:28,Lf:12,Lk:10,Rf:-12,Rk:12,dr:.03});
PO.aimK=add(PO.aim,{rf:14,lf:12,sx:-4});
PO.leap=P({sx:10,lf:125,le:20,rf:-25,re:25,Lf:72,Lk:42,Rf:-32,Rk:35});
PO.tuckJ=P({sx:22,hx:-10,lf:70,le:60,rf:70,re:60,Lf:105,Lk:125,Rf:92,Rk:122});
PO.land=P({sx:42,hx:-20,lf:55,le:35,rf:55,re:35,Lf:82,Lk:105,Rf:70,Rk:110,dr:.38});
PO.hang=P({sx:-4,hx:-6,lf:172,lo:6,le:6,rf:172,ro:6,re:6,Lf:14,Lk:24,Rf:6,Rk:34});
PO.pike=P({sx:12,hx:6,lf:172,lo:6,le:4,rf:172,ro:6,re:4,Lf:62,Lk:8,Rf:58,Rk:8});
PO.fly=P({sx:6,hx:-10,lf:150,lo:15,le:25,rf:140,ro:15,re:30,Lf:45,Lk:50,Rf:25,Rk:70});
PO.stop=P({sx:-8,hx:20,lf:20,lo:45,le:30,rf:20,ro:45,re:30,Lf:22,Lk:30,Rf:-12,Rk:22,dr:.1});
PO.point=P({sx:-4,hx:18,rf:80,re:0,rt:8,lf:10,lo:20,le:30,Lf:10,Lk:10,Rf:-8,Rk:10,dr:.03});
PO.swan=P({hx:-25,lf:12,lo:84,le:4,rf:12,ro:84,re:4,Lk:4,Rk:4,Lf:2,Rf:2,bx:30});
PO.swanH=add(PO.swan,{bx:60});
PO.entry=P({hx:18,lf:176,lo:4,le:0,rf:176,ro:4,re:0,Lk:0,Rk:0,bx:168});
PO.spread=P({bx:84,hx:-55,lf:12,lo:78,le:68,rf:12,ro:78,re:68,Lo:22,Ro:22,Lk:58,Rk:58,Lf:-6,Rf:-6});
PO.track=P({bx:132,hx:-40,lf:-18,lo:16,le:4,rf:-18,ro:16,re:4,Lo:6,Ro:6,Lk:6,Rk:6});
PO.tumble=P({bx:40,by:30,sx:20,lf:40,lo:60,le:40,rf:-20,ro:70,re:30,Lf:40,Lk:70,Rf:-10,Rk:20});
PO.aPunch=add(PO.spread,{rf:150,ro:-72,re:-64,sy:18,hy:-10});
PO.shove=add(PO.spread,{rf:150,ro:-70,re:-64,lf:150,lo:-70,le:-64,hx:10});
PO.aElbow=add(PO.spread,{ro:-10,re:82,rt:-40,sy:-36,hy:-30});
PO.reach=add(PO.spread,{rf:135,ro:-64,re:-40,lf:135,lo:-64,le:-40,hx:5});
PO.aHit=add(PO.spread,{hx:-35,hy:32,sy:26,lo:30,Rk:40});
PO.flail=add(PO.spread,{lo:40,le:-40,ro:-20,sz:22,hx:-20,Lf:30,Rk:40,by:25});
PO.aKick=add(PO.spread,{Rf:68,Rk:-50,Lk:20});
PO.clutch=add(PO.spread,{lf:66,lo:-60,le:52,lt:30,rf:66,ro:-60,re:52,rt:30,hx:8});
const PROC={
  run:(t,o={})=>{ const f=o.f??2.7, ph=t*f*Math.PI*2+(o.ph??0), s=Math.sin(ph), c=Math.cos(ph);
    return P({sx:14+(o.lean??0),sy:8*s,hx:-6,lf:12-52*s,lo:8,le:88,rf:12+52*s,ro:8,re:88,Lf:14+46*s,Lk:22+62*Math.max(0,c),Rf:14-46*s,Rk:22+62*Math.max(0,-c),dr:.06+.05*Math.abs(Math.cos(ph)),bz:o.bz??0}); },
  breath:(t,o={})=>{ const s=Math.sin(t*(o.f??1.6)*Math.PI*2); return P({sx:s*(o.a??1.5),hx:-s*(o.a??1.5)*.6,lf:s*(o.a??1.5)*.6,rf:s*(o.a??1.5)*.6}); },
  flutter:(t,o={})=>{ const s=Math.sin(t*9+(o.ph??0)), c=Math.cos(t*7.3+(o.ph??0)); return P({lo:3*s,ro:-3*c,Lk:4*c,Rk:4*s,le:3*c,re:3*s}); }
};

/* ---------- actor (keyframed) ---------- */
class Actor{
  constructor(man,keys,opt={}){ this.J=man; this.keys=[]; this.over=opt.over; let prev={pos:[0,0,0],ry:0,tz:0,tx:0};
    for(const k0 of keys){ const k={...k0}; if(k.piv){ const L=k.L??2.25, th=(k.tz??0)*D2R; k.pos=[k.piv[0]+L*Math.sin(th),k.piv[1]-L*Math.cos(th),k.piv[2]]; }
      k.pos=k.pos??prev.pos; k.ry=k.ry??prev.ry; k.tz=k.tz??prev.tz; k.tx=k.tx??prev.tx; k.p=k.p??prev.p??'stand'; this.keys.push(k); prev=k; }
    this.q=new THREE.Quaternion(); this.qa=new THREE.Quaternion(); this.e=new THREE.Euler();
  }
  pose(k,t){ let a; if(typeof k.p==='string'){ a = k.p[0]==='~' ? PROC[k.p.slice(1)](t,k.o) : PO[k.p]; } else a=k.p; if(!a) throw new Error('pose '+k.p); return k.add?add(a,k.add):a; }
