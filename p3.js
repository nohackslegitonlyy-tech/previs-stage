    new Puff(g,{t0:2.06,at:impact,dir:[-.2,.2,1],n:60,spread:.9,speed:[.4,1.6],life:1.8,size:.25,grow:3,color:0xa8a49a,op:.55,drag:2.5,rise:.1,seed:4}) ];
  const hole=new THREE.Mesh(new THREE.CircleGeometry(.03,12),MB(0x111111)); hole.position.set(.8,1.66,.256); g.add(hole);
  const chip=box(.09,.11,.04,conc,.84,1.66,.24,g); // corner chunk that breaks off
  S.update=(a)=>{ actH.update(a); actE.update(a); fx.forEach(f=>f.update(a)); hole.visible=a>2.06; chip.visible=a<2.06; };
  S.focus=()=>[.2,1.5,0];
  S.cam=rt=>{ const u=clamp(rt/3,0,1), e=EASE.io(u); const pk=EASE.io(clamp((rt-1.6)/.5,0,1)); return {p:[lerp(.3,.45,e),1.6,lerp(2.5,1.55,e)],t:[lerp(.05,.55,pk),1.58,lerp(0,.1,pk)],mm:lerp(35,45,e)}; };
  S.env=()=>{ scene.fog=new THREE.FogExp2(0x0b1222,.05); hemi.color.set(0x8090b0); hemi.groundColor.set(0x201a18); hemi.intensity=.3; renderer.toneMappingExposure=1.25; };
  return S; })());

/* SHOT 3: PARKOUR */
const CITY=(g,seed)=>{ const r=rng(seed); const mats=[0,1,2,3].map(i=>M(0xffffff,{map:T.windows(['#5a5550','#6b625a','#4c5058','#77685c'][i],.25,seed+i,[2,4]),r:.85}));
  for(let i=0;i<70;i++){ const w=6+r()*10,h=10+r()*40,d=6+r()*10; const a=r()*Math.PI*2, R=45+r()*80; const b=box(w,h,d,mats[i%4],Math.cos(a)*R,h/2-4,Math.sin(a)*R-20,g,false); } };
SHOTS.push((()=>{ const g=new THREE.Group(); const S={name:'Parkour',g,dur:3.0,speed:8,ar:6};
  skyDome([[0,'#3a5c8c'],[.45,'#e8a466'],[.5,'#f6c48a'],[1,'#6b5e5a']],g);
  CITY(g,31);
  const facade=(c,s)=>M(0xffffff,{map:T.windows(c,.15,s,[3,5]),r:.85}), roofM=M(0x8f8b84,{map:T.concrete([6,4]),r:.9});
  const bld=(x0,x1,top,c,s)=>{ const w=x1-x0; box(w,top+3.9,9,facade(c,s),(x0+x1)/2,(top-4.1)/2,0,g); box(w+.3,.35,9.3,roofM,(x0+x1)/2,top+.175-.35,0,g); box(w,.5,.25,roofM,(x0+x1)/2,top+.25,4.4,g); box(w,.5,.25,roofM,(x0+x1)/2,top+.25,-4.4,g); };
  bld(-18,-2,12,'#6e5a4a',1); bld(1.2,9.2,11,'#5d6570',2); bld(11.5,22,10.2,'#7a6a58',3);
  const conc=M(0x9a958c,{map:T.concrete([3,1]),r:.9}); box(3.4,3,.35,conc,5.1,12.5,-1.75,g); // wall-run wall on roof B
  box(1.4,1,1.2,M(0x9aa0a6,{r:.5,m:.4}),-9,12.5,2.2,g); box(1,.8,1,M(0x9aa0a6,{r:.5,m:.4}),-13,12.4,-2.2,g);
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,2.2,16),M(0x6b4a33,{r:.8})); tank.position.set(16,12.3,-2.5); tank.castShadow=true; g.add(tank);
  const pipeM=M(0x5a5f66,{r:.35,m:.8}); for(const z of [-1.6,1.6]){ const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.6,8),pipeM); p.position.set(8.5,12.3,z); g.add(p); }
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,3.2,8),pipeM); bar.rotation.x=Math.PI/2; bar.position.set(8.5,13.3,0); g.add(bar);
  dirLight(g,0xffc88a,3.2,[-20,30,18],[2,10,0],22);
  const H=makeMan({shirt:0xe2602d,pants:0x1f2328}); g.add(H.mover);
  const sw=(tz)=>{ const th=tz*D2R; return [8.5+2.25*Math.sin(th),13.3-2.25*Math.cos(th),0]; };
  const actH=new Actor(H,[
    {t:0,p:'~run',pos:[-6.6,12,0],ry:90},{t:.42,p:'~run',pos:[-2.35,12,0]},{t:.5,p:'leap',pos:[-1.6,12.3,0],e:'out'},
    {t:.7,p:'tuckJ',pos:[.2,12.6,0]},{t:.92,p:'land',pos:[2.6,11,0],pe:'in'},{t:1.02,p:'land',pos:[3.0,11,-.2]},
    {t:1.12,p:'~run',pos:[3.6,11,-.7]},{t:1.22,p:'~run',o:{bz:-38,lean:4},pos:[4.0,11.7,-1.05]},{t:1.62,p:'~run',o:{bz:-42,lean:4},pos:[6.4,12.2,-1.1],arc:.35},
    {t:1.72,p:'fly',pos:[7.0,12.1,-.8]},{t:2.0,p:'hang',piv:[8.5,13.3,0],tz:-8,e:'lin'},
    {t:2.18,p:'hang',piv:[8.5,13.3,0],tz:30},{t:2.36,p:'pike',piv:[8.5,13.3,0],tz:88},
    {t:2.62,p:'fly',pos:[10.9,12.0,0],tz:40,e:'out'},{t:2.82,p:'land',pos:[12.6,10.2,0],tz:0,pe:'in'},{t:3.0,p:'~run',pos:[13.4,10.2,0]}
  ]);
  const thug=c=>makeMan({shirt:c,pants:0x17191d,hair:0x111}); const Es=[thug(0x33373d),thug(0x3d3530),thug(0x2b3136)]; Es.forEach(e=>g.add(e.mover));
  const actE=[ new Actor(Es[0],[{t:0,p:'~run',o:{ph:1},pos:[-11,12,.8],ry:90},{t:2.15,p:'~run',o:{ph:1},pos:[-3.0,12,.6]},{t:2.4,p:'stop',pos:[-2.7,12,.6]},{t:3,p:'point',ry:80}]),
    new Actor(Es[1],[{t:0,p:'~run',o:{ph:2.2},pos:[-12.8,12,-1],ry:90},{t:2.5,p:'~run',o:{ph:2.2},pos:[-3.4,12,-1.2]},{t:2.75,p:'stop',pos:[-3.0,12,-1.2]},{t:3,p:'stop'}]),
    new Actor(Es[2],[{t:0,p:'~run',o:{ph:4},pos:[-14.6,12,.1],ry:90},{t:3,p:'~run',o:{ph:4},pos:[-5.6,12,.1]}]) ];
  const dust=[new Puff(g,{t0:.92,at:[2.7,11.05,0],dir:[1,.2,0],n:40,speed:[.5,1.8],life:1.2,size:.4,color:0xb8aa94,op:.5,seed:6}),new Puff(g,{t0:2.82,at:[12.7,10.25,0],dir:[1,.2,0],n:40,speed:[.5,1.8],life:1,size:.4,color:0xb8aa94,op:.5,seed:7})];
  S.update=a=>{ actH.update(a); actE.forEach(x=>x.update(a)); dust.forEach(d=>d.update(a)); };
  S.focus=()=>{ const p=H.mover.position; return [p.x,p.y+1,p.z]; };
  S.cam=rt=>{ actH.update(rt); const p=H.mover.position; return {p:[p.x*.75+1.5,13.6,11.5],t:[p.x*.95+.8,11.9,0],mm:30}; };
  S.env=()=>{ scene.fog=new THREE.Fog(0xe6b58a,40,260); hemi.color.set(0xbfd4ff); hemi.groundColor.set(0x5a4434); hemi.intensity=.75; renderer.toneMappingExposure=1.0; };
  return S; })());

/* SHOT 4: DIVE */
SHOTS.push((()=>{ const g=new THREE.Group(); const S={name:'Dive',g,dur:2.0,speed:6,ar:5};
  skyDome([[0,'#2c3f6e'],[.42,'#e7865a'],[.5,'#ffcf8a'],[1,'#1b2a3a']],g);
  const r=rng(41); const bm=[0,1,2].map(i=>M(0xffffff,{map:T.windows(['#5d5048','#4f5560','#6e5f50'][i],.3,50+i,[2,4]),r:.85}));
  for(let i=0;i<26;i++){ const w=6+r()*8,h=8+r()*24; box(w,h,7,bm[i%3],-40+i*7+r()*3,h/2-1,-70-r()*30,g,false); }
  box(14,14,12,M(0xffffff,{map:T.windows('#6a5a4c',.2,44,[3,4]),r:.85}),-7,3,0,g); // the building, edge at x=0, top y=10
  box(14.3,.4,12.3,M(0x8f8b84,{map:T.concrete([5,4])}),-7,10,0,g);
  box(4,1.2,30,M(0x7b776f,{map:T.concrete([1,8])}),-2,.2,0,g); // quay
  const wgeo=new THREE.PlaneGeometry(260,260,90,90); wgeo.rotateX(-Math.PI/2); const water=new THREE.Mesh(wgeo,M(0x3a7d9c,{r:.3,m:.15,op:.93})); water.position.set(120,0,0); water.receiveShadow=true; g.add(water); const wbase=wgeo.attributes.position.array.slice();
  const boat=new THREE.Group(); g.add(boat); box(6,1.2,2.2,M(0xd9d4c8,{r:.5}),0,.4,0,boat); box(2,1.4,1.6,M(0xe9e6de),-.8,1.6,0,boat); boat.position.set(20,0,-14); boat.rotation.y=.4;
  dirLight(g,0xffb070,3.0,[30,16,24],[3,4,0],18);
  const H=makeMan({shirt:0xe2602d,pants:0x1f2328}); g.add(H.mover); const T1=makeMan({shirt:0x33373d,pants:0x17191d,hair:0x111}); g.add(T1.mover);
  const actH=new Actor(H,[
    {t:0,p:'~run',pos:[-4.2,10.2,0],ry:90},{t:.34,p:'~run',pos:[-.4,10.2,0]},{t:.44,p:'leap',pos:[.4,10.5,0],e:'out'},
    {t:.75,p:'swan',pos:[2.0,10.9,0]},{t:1.15,p:'swanH',pos:[3.4,8.0,0],pe:'in'},{t:1.55,p:'entry',pos:[4.3,3.0,0],pe:'in'},
    {t:1.72,p:'entry',pos:[4.55,.2,0],pe:'lin'},{t:2.0,p:'entry',pos:[4.8,-2.6,0]}
  ]);
  const actT=new Actor(T1,[{t:0,p:'~run',o:{ph:1},pos:[-12,10.2,.8],ry:90},{t:1.55,p:'~run',o:{ph:1},pos:[-.9,10.2,.6]},{t:1.75,p:'stop',pos:[-.5,10.2,.6]},{t:2,p:'point',ry:95}]);
  const fx=[ new Burst(g,{t0:1.66,at:[4.6,.05,0],dir:[0,1,0],n:160,spread:.45,speed:[3,9],life:[.6,1.4],size:[.03,.08],color:0xe8f4ff,shape:'sphere',floor:-.2,seed:12}),
    new Burst(g,{t0:1.68,at:[4.6,.05,0],dir:[0,.25,0],n:60,spread:1.3,speed:[2,4],life:[.4,.9],size:[.03,.06],color:0xffffff,shape:'sphere',floor:-.2,seed:13}),
    new Puff(g,{t0:1.66,at:[4.6,.3,0],dir:[0,1,0],n:50,spread:.8,speed:[1,4],life:1.2,size:.6,color:0xffffff,op:.6,seed:14}) ];
  const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),MB(0xffffff,{op:.7,side:THREE.DoubleSide})); ring.rotation.x=-Math.PI/2; ring.position.set(4.6,.03,0); g.add(ring);
  S.update=(a,rt)=>{ actH.update(a); actT.update(a); fx.forEach(f=>f.update(a)); const dt=a-1.66; ring.visible=dt>0; if(dt>0){ ring.scale.setScalar(.3+dt*3.2); ring.material.opacity=.7*Math.max(0,1-dt/1.4);}
    const p=wgeo.attributes.position.array; for(let i=0;i<p.length;i+=3){ const x=wbase[i]+120, z=wbase[i+2]; let y=Math.sin(x*.35+rt*1.7)*.08+Math.sin(z*.5-rt*1.3)*.06; if(dt>0){ const d=Math.hypot(x-4.6,z); y+=Math.sin(d*5-dt*14)*.12*Math.exp(-d*.5)*Math.exp(-dt*1.2)*(d<dt*3.5?1:0);} p[i+1]=y; } wgeo.attributes.position.needsUpdate=true; wgeo.computeVertexNormals();
    boat.position.y=Math.sin(rt*1.3)*.06; };
  S.focus=()=>{ const p=H.mover.position; return [p.x,Math.max(p.y,0)+1,p.z]; };
  S.cam=rt=>{ actH.update(rt); const p=H.mover.position; return {p:[10.5,1.4,11],t:[lerp(1,p.x,.7),Math.max(1,p.y+.8),0],mm:26}; };
  S.env=()=>{ scene.fog=new THREE.Fog(0xe7a07a,60,320); hemi.color.set(0xbfd4ff); hemi.groundColor.set(0x3a3a40); hemi.intensity=.7; renderer.toneMappingExposure=1.0; };
  return S; })());

/* SHOT 5: SKYDIVE (frame falls with the fighters; the world streams upward) */
SHOTS.push((()=>{ const g=new THREE.Group(); const S={name:'Sky',g,dur:3.0,speed:4,ar:3};
  skyDome([[0,'#1f5fb8'],[.45,'#7fb4e8'],[.52,'#d9e6f2'],[1,'#9fb3c4']],g);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshLambertMaterial({map:T.fields()})); ground.rotation.x=-Math.PI/2; ground.position.y=-1400; g.add(ground);
  const cl=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x8899aa,emissiveIntensity:.25}),260); g.add(cl); cl.frustumCulled=false;
  const r=rng(61), cls=[]; for(let i=0;i<26;i++){ const cx=(r()-.5)*160, cz=(r()-.5)*160-20, cy=r()*240; for(let j=0;j<10;j++) cls.push({x:cx+(r()-.5)*14,z:cz+(r()-.5)*10,y:cy+(r()-.5)*5,s:3+r()*5}); }
  const lines=new THREE.InstancedMesh(new THREE.BoxGeometry(.015,3.5,.015),MB(0xffffff,{op:.35}),120); g.add(lines); lines.frustumCulled=false; const ls=[]; for(let i=0;i<120;i++) ls.push({x:(r()-.5)*16,z:(r()-.5)*16-1,y:r()*40});
  // plane
  const plane=new THREE.Group(); g.add(plane); const pm=M(0xdfe3e8,{r:.4,m:.3});
  const fus=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.2,18,16),pm); fus.rotation.x=Math.PI/2; plane.add(fus); fus.castShadow=true;
  box(26,.3,3.6,pm,0,-.4,1,plane); box(.3,4,3,pm,0,2.2,-7.6,plane); box(8,.25,2.4,pm,0,.3,-7.8,plane);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(1.4,16,10),pm); nose.position.z=9; nose.scale.z=1.6; plane.add(nose);
  const eng=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,2.6,12),M(0x777,{m:.6,r:.4})); eng.rotation.x=Math.PI/2; eng.position.set(-6,-1.1,1.6); plane.add(eng);
  const door=box(1,1.8,.1,M(0x111),1.42,.1,4,plane,false); door.rotation.y=Math.PI/2;
  const fire=[0,1,2,3].map(i=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:DOT,color:i<2?0xffa030:0xff5a10,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false})); plane.add(s); return s; });
  const smoke=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({map:DOT,color:0x2b2b2e,size:5,transparent:true,opacity:.65,depthWrite:false})); const SN=160, sp=new Float32Array(SN*3); smoke.geometry.setAttribute('position',new THREE.BufferAttribute(sp,3)); smoke.frustumCulled=false; g.add(smoke);
  const planeAt=t=>({x:6+t*1.5, y:9+t*9, z:-12-t*3, rz:.5+t*.25, rx:-.35});
  dirLight(g,0xfff2dc,3.0,[30,60,20],[0,0,0],10);
  const H=makeMan({shirt:0xe2602d,pants:0x1f2328}); const E1=makeMan({shirt:0x33373d,pants:0x17191d,hair:0x111}); const E2=makeMan({shirt:0x3d3530,pants:0x17191d,hair:0x111}); g.add(H.mover,E1.mover,E2.mover);
  const pack=new THREE.Group(); box(.34,.44,.16,M(0xb8262a,{r:.6}),0,0,0,pack); box(.36,.06,.18,M(0x111),0,.12,0,pack); E1.back.add(pack); pack.position.set(0,0,-.04);
  // spin: both face the centre, heads together, rotating half a turn
  const C=[0,.05,-1.0], R=1.0, spin=[]; for(let i=0;i<=6;i++) spin.push({t:1.86+i*.1, ph:i*30});
  const off=ph=>[Math.sin(ph*D2R)*R,0,-Math.cos(ph*D2R)*R];
  const actH=new Actor(H,[
    {t:0,p:'tumble',pos:[3.6,5.6,-8.4],ry:-20},{t:.35,p:'track',pos:[2.4,3.6,-5.6],ry:-15},{t:.62,p:'track',pos:[1.3,2.0,-3.6],ry:0},
    {t:.76,p:'spread',pos:[1.0,1.55,-3.25],ry:0},{t:.86,p:'aElbow',pos:[.95,1.45,-3.15],e:'snap'},{t:1.0,p:'spread',pos:[.6,1.0,-2.8]},
    {t:1.22,p:'spread',pos:[0,.08,-1.98]},{t:1.32,p:'aPunch',pos:[0,.06,-1.86],e:'snap'},{t:1.46,p:'spread',pos:[0,.06,-1.95]},
    {t:1.6,p:'spread'},{t:1.68,p:'aHit',pos:[.05,.14,-2.2],e:'snap'},{t:1.82,p:'reach',pos:[0,.06,-1.98]},
    ...spin.map(k=>{ const o=off(k.ph); return {t:k.t,p:'reach',pos:[C[0]+o[0],C[1]+o[1],C[2]+o[2]],ry:-k.ph}; }),
    {t:2.56,p:'shove',pos:[0,.1,.05],ry:-180,e:'snap'},{t:2.72,p:'clutch',pos:[.1,.3,.25],ry:-170},{t:3.0,p:'clutch',pos:[.2,.45,.45],ry:-150}
  ],{over:t=>PROC.flutter(t)});
  const actE1=new Actor(E1,[
    {t:0,p:'spread',pos:[0,0,0],ry:180},{t:1.2,p:'spread',pos:[0,0,-.02]},{t:1.36,p:'aHit',pos:[.05,.05,.2],e:'snap'},{t:1.5,p:'spread',pos:[0,0,.1]},
    {t:1.62,p:'aPunch',pos:[0,0,-.06],e:'snap'},{t:1.8,p:'spread',pos:[0,0,0]},
    ...spin.map(k=>{ const o=off(k.ph); return {t:k.t,p:'flail',pos:[C[0]-o[0],C[1]-.05,C[2]-o[2]],ry:180-k.ph}; }),
    {t:2.6,p:'flail',pos:[-.2,-.5,-2.7],ry:-10,e:'snap'},{t:3.0,p:'tumble',pos:[-1.6,-2.8,-5.4],ry:-120}
  ],{over:t=>PROC.flutter(t,{ph:2})});
  const actE2=new Actor(E2,[
    {t:0,p:'track',pos:[-6,2.6,-2.6],ry:95},{t:.6,p:'track',pos:[-2.4,1.8,-3.1],ry:92},{t:.8,p:'aPunch',pos:[-1.1,1.55,-3.15],ry:90,e:'snap'},
    {t:.9,p:'aHit',pos:[-1.3,1.75,-3.1],e:'snap'},{t:1.3,p:'tumble',pos:[-4.5,4.5,-2],ry:20},{t:3,p:'tumble',pos:[-11,9,0],ry:-300}
  ],{over:t=>PROC.flutter(t,{ph:4})});
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), v=new THREE.Vector3(), sc=new THREE.Vector3();
  S.update=(a,rt)=>{ actH.update(a); actE1.update(a); actE2.update(a);
    if(a>=2.52 && pack.parent!==H.rhand){ H.rhand.add(pack); pack.position.set(0,-.12,.08); pack.rotation.set(.4,0,0); } else if(a<2.52 && pack.parent!==E1.back){ E1.back.add(pack); pack.position.set(0,0,-.04); pack.rotation.set(0,0,0); }
