  update(t){ const K=this.keys; let i=0; while(i<K.length-1 && t>=K[i+1].t) i++;
    const k0=K[i], k1=K[Math.min(i+1,K.length-1)]; let u = k1===k0?0:clamp((t-k0.t)/(k1.t-k0.t),0,1);
    const eu=EASE[k1.e||'io'](u), pa=this.pose(k0,t), pb=this.pose(k1,t), out=new Float32Array(NC);
    for(let c=0;c<NC;c++) out[c]=lerp(pa[c],pb[c],eu);
    if(this.over){ const ov=this.over(t); for(let c=0;c<NC;c++) out[c]+=ov[c]; }
    this.J.set(out);
    const pu = k1.pe ? EASE[k1.pe](u) : u; const m=this.J.mover;
    if(k1.piv && k0.piv){ const th=lerp(k0.tz,k1.tz,EASE[k1.e||'io'](u))*D2R, L=k1.L??2.25; m.position.set(k1.piv[0]+L*Math.sin(th),k1.piv[1]-L*Math.cos(th),k1.piv[2]); this.th=th; }
    else { m.position.set(lerp(k0.pos[0],k1.pos[0],pu),lerp(k0.pos[1],k1.pos[1],pu),lerp(k0.pos[2],k1.pos[2],pu)); if(k1.arc) m.position.y+=4*k1.arc*pu*(1-pu); this.th=lerp(k0.tz,k1.tz,eu)*D2R; }
    const ry=lerp(k0.ry,k1.ry,eu)*D2R, tx=lerp(k0.tx,k1.tx,eu)*D2R;
    this.q.setFromAxisAngle(ZA,this.th); this.qa.setFromAxisAngle(XA,tx); this.q.multiply(this.qa); this.qa.setFromAxisAngle(YA,ry); this.q.multiply(this.qa); m.quaternion.copy(this.q);
    this.out=out;
  }
}
const XA=new THREE.Vector3(1,0,0), YA=new THREE.Vector3(0,1,0), ZA=new THREE.Vector3(0,0,1);

/* ---------- effects (pure functions of time, so scrubbing works) ---------- */
class Burst{
  constructor(parent,o){ this.o=o; const r=rng(o.seed??1), n=o.n; this.p=[];
    const geo = o.shape==='sphere'? new THREE.IcosahedronGeometry(1,0) : new THREE.BoxGeometry(1,1,1);
    const mat = o.glow? MB(o.color,{add:true}) : M(o.color,{r:.9});
    this.mesh=new THREE.InstancedMesh(geo,mat,n); this.mesh.castShadow=!o.glow; this.mesh.frustumCulled=false; parent.add(this.mesh);
    const N=new THREE.Vector3(...o.dir).normalize(); const tmp=new THREE.Vector3();
    for(let i=0;i<n;i++){ do{ tmp.set(r()*2-1,r()*2-1,r()*2-1);}while(tmp.lengthSq()>1); const d=N.clone().addScaledVector(tmp,o.spread).normalize();
      this.p.push({d,s:lerp(o.speed[0],o.speed[1],r()),l:lerp(o.life[0],o.life[1],r()),z:lerp(o.size[0],o.size[1],r()),ax:new THREE.Vector3(r()-.5,r()-.5,r()-.5).normalize(),sp:r()*20,dl:(o.delay??0)*r(),st:o.stretch?1:0}); }
    this.m4=new THREE.Matrix4(); this.qq=new THREE.Quaternion(); this.v=new THREE.Vector3(); this.sc=new THREE.Vector3();
  }
  update(t){ const o=this.o; for(let i=0;i<this.p.length;i++){ const q=this.p[i]; const dt=t-o.t0-q.dl; let s=0;
      if(dt>0 && dt<q.l){ const drag=o.drag??0, k=drag? (1-Math.exp(-drag*dt))/drag : dt;
        this.v.set(o.at[0]+q.d.x*q.s*k, o.at[1]+q.d.y*q.s*k-.5*(o.g??9.8)*dt*dt, o.at[2]+q.d.z*q.s*k);
        if(o.floor!==undefined && this.v.y<o.floor) this.v.y=o.floor;
        s=q.z*(1-Math.pow(dt/q.l,3)); this.qq.setFromAxisAngle(q.ax,q.sp*dt);
        if(q.st){ this.qq.setFromUnitVectors(YA,q.d); this.sc.set(s*.3,s*3,s*.3);} else this.sc.set(s,s,s); }
      else { this.v.set(0,-999,0); this.sc.set(0,0,0); }
      this.m4.compose(this.v,this.qq,this.sc); this.mesh.setMatrixAt(i,this.m4); }
    this.mesh.instanceMatrix.needsUpdate=true; }
}
class Puff{ // soft sprite cloud: dust, mist, smoke
  constructor(parent,o){ this.o=o; const r=rng(o.seed??2), n=o.n; this.geo=new THREE.BufferGeometry(); this.pos=new Float32Array(n*3); this.geo.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    this.mat=new THREE.PointsMaterial({color:o.color,size:o.size,map:DOT,transparent:true,depthWrite:false,opacity:0,sizeAttenuation:true,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending});
    this.pts=new THREE.Points(this.geo,this.mat); this.pts.frustumCulled=false; parent.add(this.pts); this.p=[];
    const N=new THREE.Vector3(...(o.dir??[0,1,0])).normalize(), tmp=new THREE.Vector3();
    for(let i=0;i<n;i++){ do{tmp.set(r()*2-1,r()*2-1,r()*2-1);}while(tmp.lengthSq()>1); this.p.push({d:N.clone().addScaledVector(tmp,o.spread??1).normalize(),s:lerp(o.speed[0],o.speed[1],r()),j:tmp.clone()}); } }
  update(t){ const o=this.o, dt=t-o.t0; const on=dt>0&&dt<o.life; this.pts.visible=on; if(!on) return;
    const u=dt/o.life; this.mat.opacity=(o.op??.6)*Math.min(1,dt*8)*(1-u)*(1-u); this.mat.size=o.size*(1+u*(o.grow??2));
    const k=(1-Math.exp(-(o.drag??3)*dt))/(o.drag??3);
    for(let i=0;i<this.p.length;i++){ const q=this.p[i]; this.pos[i*3]=o.at[0]+q.d.x*q.s*k+q.j.x*.05; this.pos[i*3+1]=o.at[1]+q.d.y*q.s*k+(o.rise??0)*dt; this.pos[i*3+2]=o.at[2]+q.d.z*q.s*k; }
    this.geo.attributes.position.needsUpdate=true; }
}
class Flash{ constructor(parent,o){ this.o=o; this.sp=new THREE.Sprite(new THREE.SpriteMaterial({map:DOT,color:o.color,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false})); this.sp.position.set(...o.at); parent.add(this.sp);
    this.l=new THREE.PointLight(o.color,0,o.dist??8,2); this.l.position.set(...o.at); parent.add(this.l); }
  update(t){ const o=this.o, dt=t-o.t0, on=dt>=0&&dt<o.dur; this.sp.visible=on; const k=on?1-dt/o.dur:0; this.sp.scale.setScalar(o.size*(.6+.6*k)); this.sp.material.opacity=k; this.l.intensity=k*o.int; } }
class Tracer{ constructor(parent,o){ this.o=o; this.m=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,6),MB(0xffe7a0,{add:true})); parent.add(this.m); this.a=new THREE.Vector3(...o.from); this.b=new THREE.Vector3(...o.to); this.d=this.b.clone().sub(this.a); this.len=this.d.length(); this.m.quaternion.setFromUnitVectors(YA,this.d.clone().normalize()); }
  update(t){ const o=this.o, u=(t-o.t0)/(o.t1-o.t0); this.m.visible=u>=0&&u<=1.05; if(!this.m.visible)return; const L=Math.min(o.seg,this.len); const c=clamp(u,0,1)*this.len; const s=Math.max(0,c-L); this.m.scale.set(1,Math.max(.01,c-s),1); this.m.position.copy(this.a).addScaledVector(this.d,(s+c)/2/this.len); } }

/* ---------- shots ---------- */
const SHOTS=[];
function people(g){ const H=makeMan({shirt:0xe2602d,pants:0x1f2328,gloves:true}); return H; }

/* SHOT 1: FIGHT */
SHOTS.push((()=>{ const g=new THREE.Group(); const S={name:'Fight',g,dur:4.0,speed:2,ar:1};
  skyDome([[0,'#05070b'],[1,'#0a0d12']],g,120);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),M(0x777,{map:T.concrete([10,10]),r:.75})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; g.add(floor);
  const wallM=M(0x555,{map:T.concrete([4,2]),r:.9});
  box(40,10,.5,wallM,0,5,-12,g,false); box(.5,10,40,wallM,-14,5,0,g,false); box(.5,10,40,wallM,14,5,0,g,false); box(40,10,.5,wallM,0,5,12,g,false);
  for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5],[-5,-11],[5,11]]) box(.7,10,.7,M(0x6c6a66,{map:T.concrete([1,6])}),x,5,z,g);
  const wood=M(0xffffff,{map:T.wood()}); for(const [x,z,s,r] of [[-3.2,-2.4,1,0.3],[-3.2,-2.4,.8,1.1],[3.4,1.8,1.1,-.4],[2.6,-3.6,.9,.2],[-2.8,3.2,1,.8]]){ const b=box(s,s,s,wood,x,s/2+(r>1?1:0),z,g); b.rotation.y=r; }
  const lampM=MB(0xffe2b0); for(const [x,z] of [[0,0],[-6,-6],[6,6]]){ const c=new THREE.Mesh(new THREE.ConeGeometry(.35,.3,16,1,true),M(0x222,{r:.5})); c.position.set(x,4.2,z); g.add(c); const b=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),lampM); b.position.set(x,4.05,z); g.add(b); box(.02,6,.02,M(0x111),x,7.3,z,g,false); }
  const spot=new THREE.SpotLight(0xffd9a8,420,16,0.8,0.5,1.5); spot.position.set(0,4.1,0); spot.target.position.set(0,0,0); spot.castShadow=true; spot.shadow.mapSize.set(2048,2048); spot.shadow.bias=-.0004; g.add(spot,spot.target);
  const rim=new THREE.DirectionalLight(0x6fa8ff,1.6); rim.position.set(-6,5,-8); g.add(rim); const fill=new THREE.DirectionalLight(0xffc89a,.7); fill.position.set(5,3,4); g.add(fill);
  const motes=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({map:DOT,size:.04,color:0xffe8c0,transparent:true,opacity:.5,depthWrite:false})); { const r=rng(21),a=new Float32Array(600); for(let i=0;i<600;i++)a[i]=i%3==1?r()*4:(r()-.5)*5; motes.geometry.setAttribute('position',new THREE.BufferAttribute(a,3)); } g.add(motes);
  const A=makeMan({shirt:0xe2602d,pants:0x1f2328,gloves:true,sleeve:false}); const B=makeMan({shirt:0x2b8fc4,pants:0x262a30,gloves:true,sleeve:false,hair:0x2a1d12}); g.add(A.mover,B.mover);
  const za=-.56, zb=.56;
  const actA=new Actor(A,[
    {t:0,p:'guard',pos:[0,0,za]},{t:.12,p:'guard',pos:[0,0,za+.04]},{t:.22,p:'jab',pos:[0,0,za+.12],e:'snap'},{t:.34,p:'guard',pos:[0,0,za+.02]},
    {t:.5,p:'guard'},{t:.58,p:'hitH',pos:[.02,0,za-.08],e:'snap'},{t:.78,p:'guard',pos:[0,0,za-.04]},{t:.92,p:'guard',pos:[0,0,za+.08]},
    {t:1.02,p:'body',pos:[0,0,za+.22],e:'snap'},{t:1.18,p:'guard',pos:[0,0,za+.06]},{t:1.4,p:'guard',pos:[0,0,za+.06]},
    {t:1.55,p:'duck',pos:[0,0,za+.1],e:'out'},{t:1.74,p:'duck',pos:[0,0,za+.12]},{t:1.88,p:'upper',pos:[0,0,za+.26],e:'snap'},{t:2.0,p:'upper'},
    {t:2.12,p:'guard',pos:[0,0,za+.14]},{t:2.28,p:'guard'},{t:2.34,p:'hitB',pos:[0,0,za-.18],e:'snap'},{t:2.46,p:'recoil',pos:[0,0,za-.5],e:'out'},{t:2.55,p:'recoil',pos:[0,0,za-.56]}
  ],{over:t=>PROC.breath(t,{f:2.4,a:2})});
  const actB=new Actor(B,[
    {t:0,p:'guard',pos:[0,0,zb],ry:180},{t:.2,p:'guard'},{t:.27,p:'slip',e:'snap'},{t:.38,p:'guard'},{t:.44,p:'hookW',pos:[0,0,zb-.03]},
    {t:.53,p:'hook',pos:[0,0,zb-.12],e:'snap'},{t:.68,p:'guard',pos:[0,0,zb-.04]},{t:.96,p:'guard'},{t:1.05,p:'hitB',pos:[0,0,zb+.12],e:'snap'},
    {t:1.22,p:'guard',pos:[0,0,zb+.06]},{t:1.4,p:'kickW',pos:[0,0,zb+.02]},{t:1.6,p:'kick',pos:[0,0,zb-.06],e:'out'},{t:1.76,p:'kickF',e:'lin'},
    {t:1.86,p:'guard',pos:[0,0,zb-.08]},{t:1.95,p:'hitBig',pos:[0,0,zb+.12],e:'snap'},{t:2.12,p:'guard',pos:[0,0,zb+.22]},
    {t:2.24,p:'fkC',pos:[0,0,zb+.14]},{t:2.32,p:'fk',pos:[0,0,zb+.02],e:'snap'},{t:2.46,p:'guard',pos:[0,0,zb+.1]},{t:2.55,p:'guard'}
  ],{over:t=>PROC.breath(t+.4,{f:2.3,a:2})});
  // impact pops (sweat spray) on hits
  const fx=[ [.58,[0,1.62,za+.05],[-.4,.3,-1]],[1.05,[0,1.15,zb-.1],[.3,.2,1]],[1.95,[0,1.6,zb-.05],[0,.6,1]],[2.34,[0,1.2,za+.1],[0,.1,-1]] ]
    .map(([t0,at,dir],i)=>new Burst(g,{t0,at,dir,n:26,spread:.7,speed:[1.2,3],life:[.25,.6],size:[.008,.018],color:0xdfeeff,shape:'sphere',glow:true,g:3,seed:i+5}));
  // slow-mo map: action 0-1.4 at 1x, 1.4-1.95 over 2.0s, then 1x
  S.slow=[1.4,3.4];
  S.map=rt=> rt<1.4? rt : rt<3.4 ? 1.4+(rt-1.4)*(.55/2.0) : 1.95+(rt-3.4);
  S.update=(a,rt)=>{ actA.update(a); actB.update(a); fx.forEach(f=>f.update(a)); motes.rotation.y=rt*.05; };
  S.focus=()=>[0,1.2,0];
  S.cam=rt=>{ const slow=rt>1.4&&rt<3.4; const ang=.95+rt*.16, r=slow?2.4:3.1; return {p:[Math.cos(ang)*r,slow?1.0:1.45,Math.sin(ang)*r],t:[0,1.25,0],mm:slow?40:32}; };
  S.env=()=>{ scene.fog=new THREE.FogExp2(0x0a0d12,.045); hemi.color.set(0x9aa4b8); hemi.groundColor.set(0x2a2420); hemi.intensity=.45; renderer.toneMappingExposure=1.1; };
  return S; })());

/* SHOT 2: GUNFIGHT */
SHOTS.push((()=>{ const g=new THREE.Group(); const S={name:'Gunfight',g,dur:3.0,speed:2,ar:1};
  skyDome([[0,'#03050a'],[.6,'#0b1222'],[1,'#141b2c']],g,200);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,30),M(0x2a2c31,{map:T.asphalt([12,6]),r:.32,m:.25})); ground.rotation.x=-Math.PI/2; ground.position.x=8; ground.receiveShadow=true; g.add(ground);
  const brick=M(0xffffff,{map:T.brick([10,4]),r:.85});
  box(20,8,.6,brick,-9.45,4,-.6,g); // wall he leans on, face at z=-0.3
  const conc=M(0x8a8884,{map:T.concrete([1,4]),r:.9});
  const pillar=box(.6,4.2,.55,conc,.85,2.1,-.025,g); // pillar x .55-1.15, z -.3-.25
  box(14,8,.6,brick,8,4,-.6,g); box(.6,8,10,brick,15,4,4,g);
  box(1.8,1.2,1,M(0x2f4a3a,{r:.6}),-3.4,.6,.4,g); // dumpster
  const car=new THREE.Group(); g.add(car); car.position.set(11.6,0,2.4); box(1.8,.7,4.2,M(0x5b1a1a,{r:.3,m:.5}),0,.55,0,car); box(1.6,.55,2.2,M(0x161a20,{r:.2,m:.6}),0,1.15,-.2,car);
  const neon=box(1.6,.35,.08,MB(0xff3d8b),-1.4,3.1,-.28,g,false); const nl=new THREE.PointLight(0xff3d8b,2.2,6,2); nl.position.set(-1.4,3,.4); g.add(nl);
  const lamp=new THREE.PointLight(0xffb066,45,14,1.8); lamp.position.set(3.2,4.4,2.2); lamp.castShadow=true; lamp.shadow.mapSize.set(1024,1024); g.add(lamp); box(.08,4.6,.08,M(0x222),3.2,2.3,2.6,g); box(.5,.12,.3,MB(0xffd9a0),3.2,4.5,2.4,g,false);
  const moon=dirLight(g,0x8fb0ff,1.5,[-3,10,12],[0,0,0],8); const key=new THREE.SpotLight(0xffd2a0,30,8,.5,.6,1.5); key.position.set(-1.2,2.6,2.4); key.target.position.set(.2,1.5,0); g.add(key,key.target);
  const H=makeMan({shirt:0x3b2a22,pants:0x22252b,hair:0x0d0b09}); g.add(H.mover);
  const E=makeMan({shirt:0x2a2d33,pants:0x17191d}); g.add(E.mover);
  const gun=()=>{ const gg=new THREE.Group(); box(.035,.17,.05,M(0x111,{r:.4,m:.6}),0,-.11,0,gg,true); box(.03,.06,.09,M(0x111,{r:.4,m:.6}),0,-.03,-.03,gg); return gg; };
  H.rhand.add(gun()); E.rhand.add(gun());
  const actH=new Actor(H,[
    {t:0,p:'lean',pos:[0,0,-.06]},{t:1.0,p:'lean'},{t:1.3,p:'lean',add:{hy:28,hx:-2}},
    {t:1.8,p:'peek',pos:[.22,0,.02],add:{hy:-10,sy:-12,sz:-8}},{t:2.0,p:'peek',pos:[.4,0,.1]},{t:2.07,p:'peek',add:{hx:-6}},
    {t:2.22,p:'tuck',pos:[.06,0,-.04],e:'snap'},{t:2.45,p:'tuck'},{t:3.0,p:'tuck',add:{sx:3}}
  ],{over:t=>PROC.breath(t,{f:t<2.2?.9:2.6,a:t<2.2?1.6:3})});
  const actE=new Actor(E,[{t:0,p:'aim',pos:[10.4,0,2.3],ry:-82},{t:1.95,p:'aim'},{t:2.03,p:'aimK',e:'snap'},{t:2.25,p:'aim'},{t:3,p:'aim'}]);
  const impact=[.8,1.66,.255], muzzle=[9.98,1.43,2.32];
  const fx=[ new Flash(g,{t0:2.0,dur:.07,at:muzzle,color:0xffc070,size:.7,int:60,dist:10}),
    new Tracer(g,{t0:2.0,t1:2.06,from:muzzle,to:impact,seg:1.6}),
    new Flash(g,{t0:2.06,dur:.06,at:[.8,1.66,.3],color:0xfff0c0,size:.35,int:20,dist:3}),
    new Burst(g,{t0:2.06,at:impact,dir:[-.3,.25,1],n:70,spread:.9,speed:[2,6.5],life:[.8,1.6],size:[.012,.04],color:0x9a978f,floor:.02,seed:3}),
    new Burst(g,{t0:2.06,at:impact,dir:[.2,.3,1],n:22,spread:.6,speed:[5,11],life:[.08,.22],size:[.01,.02],color:0xffb24a,glow:true,stretch:true,g:2,seed:8}),
