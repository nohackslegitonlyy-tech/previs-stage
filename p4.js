    for(let i=0;i<cls.length;i++){ const c=cls[i]; v.set(c.x,((c.y+a*45)%240)-160,c.z); sc.set(c.s,c.s*.55,c.s); m4.compose(v,q.identity(),sc); cl.setMatrixAt(i,m4);} cl.instanceMatrix.needsUpdate=true;
    for(let i=0;i<ls.length;i++){ const c=ls[i]; v.set(c.x,((c.y+a*55)%40)-20,c.z); sc.set(1,1,1); m4.compose(v,q.identity(),sc); lines.setMatrixAt(i,m4);} lines.instanceMatrix.needsUpdate=true;
    const pa=planeAt(a); plane.position.set(pa.x,pa.y,pa.z); plane.rotation.set(pa.rx,0,pa.rz);
    fire.forEach((s,i)=>{ s.position.set(-6+Math.sin(a*30+i)*.3,-1.1+Math.cos(a*23+i)*.2,-.4-i*.9); s.scale.setScalar(1.6+Math.sin(a*40+i*2)*.5-i*.2); });
    for(let i=0;i<SN;i++){ const st=-1.5+i*.03; const age=a-st; const pp=planeAt(st); sp[i*3]=pp.x-6+Math.sin(i)*age*.8; sp[i*3+1]=pp.y-1+age*12; sp[i*3+2]=pp.z-1+Math.cos(i*1.3)*age*.8; } smoke.geometry.attributes.position.needsUpdate=true; };
  S.focus=()=>{ const p=H.mover.position; return [p.x,p.y+.9,p.z]; };
  S.cam=rt=>{ const sh=Math.sin(rt*23)*.02; return {p:[3.4+sh,2.4+sh,1.2-rt*.2],t:[.3,.9,-1.4],mm:24}; };
  S.env=()=>{ scene.fog=new THREE.Fog(0xc9dcef,120,1500); hemi.color.set(0xdfeeff); hemi.groundColor.set(0x6a7a55); hemi.intensity=.9; renderer.toneMappingExposure=1.0; };
  return S; })());

SHOTS.forEach(s=>{ scene.add(s.g); s.g.visible=false; s.map=s.map||(rt=>rt); });
const CUT_LEN=SHOTS.reduce((a,s)=>a+s.dur,0);

/* ---------- state ---------- */
const st={ shot:0, rt:0, playing:true, rate:1, mode:'stage', ctl:'touch', asp:'16:9', follow:false, spd:1, take:null, cutIdx:0, cutT:0, rec:null };
const ASP={'16:9':16/9,'9:16':9/16,'2.39':2.39,'1:1':1};
const RES={'16:9':[1280,720],'9:16':[720,1280],'2.39':[1280,536],'1:1':[1080,1080]};
const cam={pos:new THREE.Vector3(), yaw:0, pitch:0, yawT:0, pitchT:0, mm:35, gq:null, gs:null, gyOff:0, shake:1}; let clk=0;
const mmToFov=mm=>2*Math.atan(12/mm)/D2R;
function lookFrom(p,t){ const d=new THREE.Vector3(t[0]-p[0],t[1]-p[1],t[2]-p[2]); cam.yaw=Math.atan2(-d.x,-d.z); cam.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z)); }
function resetCam(){ const s=SHOTS[st.shot]; const c=s.cam(0); cam.pos.set(...c.p); lookFrom(c.p,c.t); cam.yawT=cam.yaw; cam.pitchT=cam.pitch; cam.mm=c.mm; syncZoom(); cam.gyOff=0; }
let focus0=null;
function setShot(i){ SHOTS.forEach((s,j)=>s.g.visible=j===i); st.shot=i; SHOTS[i].env(); st.rt=0; resetCam(); focus0=null; renderTabs(); renderScrub(); }

/* ---------- takes ---------- */
let takes=[], cutPick={}; const LS='previs_takes_v1';
try{ takes=JSON.parse(localStorage.getItem(LS)||'[]'); cutPick=JSON.parse(localStorage.getItem(LS+'_cut')||'{}'); }catch(e){}
let db=null, dl=null;
function persist(){ try{ localStorage.setItem(LS,JSON.stringify(takes)); localStorage.setItem(LS+'_cut',JSON.stringify(cutPick)); }catch(e){} }
async function dbSave(t){ if(!db) return; try{ await db.doc('takes/'+t.id).set(t); }catch(e){} }
async function dbDel(id){ if(!db) return; try{ await db.doc('takes/'+id).delete(); }catch(e){} }
async function dbCut(){ if(!db) return; try{ await db.doc('settings/cut').set({pick:cutPick}); }catch(e){} }
setTimeout(async()=>{ const C=window.claude; if(!C||!C.use) return;
  try{ dl=await C.use('downloads'); }catch(e){}
  try{ db=await C.use('db'); if(db){ const snap=await db.collection('takes').get(); const have=new Set(takes.map(t=>t.id)); snap.docs.forEach(d=>{ const t=d.data(); if(t&&t.id&&!have.has(t.id)) takes.push({...t}); }); takes.sort((a,b)=>a.created-b.created); for(const t of takes) dbSave(t); persist(); renderTakes(); } }catch(e){}
},50);
async function saveFile(name,blob){
  if(dl){ try{ await dl.save({filename:name,data:blob}); toast('Saved '+name); return; }catch(e){ if(e&&e.code==='declined') return; toast(e&&e.code==='host_unavailable'?'This app cannot save files. Open the page in a browser.':'Could not save ('+(e&&e.code||'error')+')'); return; } }
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}

/* ---------- camera sampling ---------- */
const tmpQ=new THREE.Quaternion(), tmpE=new THREE.Euler(0,0,0,'YXZ'), tmpV=new THREE.Vector3();
function userCamPose(){ const p=cam.pos.clone(); if(st.follow){ const f=SHOTS[st.shot].focus(); if(!focus0) focus0=f; p.x+=f[0]-focus0[0]; p.y+=f[1]-focus0[1]; p.z+=f[2]-focus0[2]; }
  let q; if(cam.gq){ q=new THREE.Quaternion().setFromAxisAngle(YA,cam.gyOff).multiply(cam.gs||cam.gq); } else { tmpE.set(cam.pitch,cam.yaw,0,'YXZ'); q=new THREE.Quaternion().setFromEuler(tmpE); }
  const A=[0,.35,1.1][cam.shake]*D2R*(cam.gq?.5:1); if(A){ const t=clk; tmpE.set(A*(Math.sin(t*1.3)*.6+Math.sin(t*3.1+1)*.3+Math.sin(t*7.7+2)*.1),A*(Math.sin(t*.9+3)*.6+Math.sin(t*2.3+4)*.3+Math.sin(t*6.1)*.1),A*.6*(Math.sin(t*1.1+5)*.7+Math.sin(t*4.3)*.3),'YXZ'); q.multiply(tmpQ.setFromEuler(tmpE)); const B=A*.25; p.x+=B*Math.sin(t*1.7+1); p.y+=B*Math.sin(t*2.6+2); }
  return {p,q,fov:mmToFov(cam.mm)}; }
function defPose(si,rt){ const c=SHOTS[si].cam(rt); const p=new THREE.Vector3(...c.p); const m=new THREE.Matrix4().lookAt(p,new THREE.Vector3(...c.t),YA); return {p,q:new THREE.Quaternion().setFromRotationMatrix(m),fov:mmToFov(c.mm)}; }
function takePose(tk,rt){ const F=tk.frames; let lo=0,hi=F.length-1; if(rt<=F[0][0]) return fr(F[0]); if(rt>=F[hi][0]) return fr(F[hi]); while(hi-lo>1){ const m=(lo+hi)>>1; if(F[m][0]<=rt) lo=m; else hi=m; } const a=fr(F[lo]), b=fr(F[hi]), u=(rt-F[lo][0])/(F[hi][0]-F[lo][0]); a.p.lerp(b.p,u); a.q.slerp(b.q,u); a.fov=lerp(a.fov,b.fov,u); return a; }
const fr=f=>({p:new THREE.Vector3(f[1],f[2],f[3]),q:new THREE.Quaternion(f[4],f[5],f[6],f[7]),fov:f[8]});
function applyPose(c,asp){ camera.position.copy(c.p); camera.quaternion.copy(c.q); camera.fov=c.fov; camera.aspect=asp; camera.updateProjectionMatrix(); }

/* ---------- layout / frame guide ---------- */
let W=0,Hh=0, frameH=1;
function layout(){ W=innerWidth; Hh=innerHeight; if(!st.rendering) renderer.setSize(W,Hh,false); const a=ASP[st.asp]; const mw=W-16, mh=Hh-(W>Hh?96:150); let fw=mw, fh=fw/a; if(fh>mh){ fh=mh; fw=fh*a; } const fx=(W-fw)/2, fy=Math.max(W>Hh?50:100,(Hh-fh)/2); const f=$('#frame'); Object.assign(f.style,{left:fx+'px',top:fy+'px',width:fw+'px',height:fh+'px'}); frameH=fh; st.fy=fy; }
addEventListener('resize',layout);

/* ---------- input: joystick, look, pinch, keys ---------- */
const joy={x:0,y:0,id:null,cx:0,cy:0}; const jk=$('#joy .k'), jz=$('#joy');
jz.addEventListener('pointerdown',e=>{ joy.id=e.pointerId; const r=jz.getBoundingClientRect(); joy.cx=r.left+r.width/2; joy.cy=r.top+r.height/2; jz.setPointerCapture(e.pointerId); jmove(e); });
jz.addEventListener('pointermove',e=>{ if(e.pointerId===joy.id) jmove(e); });
const jend=e=>{ if(e.pointerId!==joy.id) return; joy.id=null; joy.x=joy.y=0; jk.style.transform=''; };
jz.addEventListener('pointerup',jend); jz.addEventListener('pointercancel',jend);
function jmove(e){ const R=jz.clientWidth/2-20; let dx=e.clientX-joy.cx, dy=e.clientY-joy.cy; const L=Math.hypot(dx,dy); if(L>R){dx*=R/L;dy*=R/L;} joy.x=dx/R; joy.y=dy/R; jk.style.transform=`translate(${dx}px,${dy}px)`; }
const ptrs=new Map(); let pinch0=0, mm0=35;
canvas.addEventListener('pointerdown',e=>{ canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; pinch0=Math.hypot(a.x-b.x,a.y-b.y); mm0=cam.mm; } });
canvas.addEventListener('pointermove',e=>{ const p=ptrs.get(e.pointerId); if(!p) return; const dx=e.clientX-p.x, dy=e.clientY-p.y; p.x=e.clientX; p.y=e.clientY;
  if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; const d=Math.hypot(a.x-b.x,a.y-b.y); if(pinch0>0){ cam.mm=clamp(mm0*d/pinch0,12,135); syncZoom(); } return; }
  if(!camEditable()) return; const k=.0042*(35/cam.mm)*(e.pointerType==='mouse'?.7:1);
  if(cam.gq) cam.gyOff-=dx*k; else { cam.yawT-=dx*k; cam.pitchT=clamp(cam.pitchT-dy*k,-1.5,1.5); } });
const pend=e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch0=0; };
canvas.addEventListener('pointerup',pend); canvas.addEventListener('pointercancel',pend);
canvas.addEventListener('wheel',e=>{ e.preventDefault(); cam.mm=clamp(cam.mm*Math.pow(1.0015,-e.deltaY),12,135); syncZoom(); },{passive:false});
const keys=new Set(); addEventListener('keydown',e=>{ if(e.target.tagName==='INPUT') return; keys.add(e.code); if(e.code==='Space'){e.preventDefault(); togglePlay();} if(e.code==='KeyR') recPress(); });
addEventListener('keyup',e=>keys.delete(e.code));
let upHeld=0; const hold=(el,v)=>{ el.addEventListener('pointerdown',()=>upHeld=v); ['pointerup','pointerleave','pointercancel'].forEach(n=>el.addEventListener(n,()=>upHeld=0)); };
hold($('#bUp'),1); hold($('#bDn'),-1);
const zr=$('#zoom'); const z2mm=v=>12*Math.pow(135/12,v/1000), mm2z=mm=>Math.log(mm/12)/Math.log(135/12)*1000;
zr.addEventListener('input',()=>{ cam.mm=z2mm(+zr.value); syncZoom(false); });
function syncZoom(slider=true){ if(slider) zr.value=mm2z(cam.mm); $('#mm').textContent=Math.round(cam.mm)+'mm'; }
const camEditable=()=>st.mode==='stage'||st.mode==='count'||st.mode==='rec';
function moveCam(dt){ if(!camEditable()) return; const s=SHOTS[st.shot].speed*st.spd*dt;
  let f=-joy.y, r=joy.x, u=upHeld; if(keys.has('KeyW')||keys.has('ArrowUp'))f+=1; if(keys.has('KeyS')||keys.has('ArrowDown'))f-=1; if(keys.has('KeyA'))r-=1; if(keys.has('KeyD'))r+=1; if(keys.has('KeyE'))u+=1; if(keys.has('KeyQ'))u-=1;
  if(keys.has('ArrowLeft')) cam.yawT+=dt*1.2; if(keys.has('ArrowRight')) cam.yawT-=dt*1.2;
  if(!f&&!r&&!u) return; let yaw=cam.yaw; if(cam.gq){ tmpE.setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(YA,cam.gyOff).multiply(cam.gq),'YXZ'); yaw=tmpE.y; }
  const fx=-Math.sin(yaw), fz=-Math.cos(yaw); cam.pos.x+=(fx*f+Math.cos(yaw)*r)*s; cam.pos.z+=(fz*f-Math.sin(yaw)*r)*s; cam.pos.y+=u*s*.7; }

/* ---------- gyro ---------- */
let gyroSeen=false; const zee=new THREE.Vector3(0,0,1), q1=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));
function onOri(e){ if(e.alpha==null) return; gyroSeen=true; if(st.ctl!=='gyro') return; const orient=(screen.orientation?.angle??window.orientation??0)*D2R;
  tmpE.set(e.beta*D2R,e.alpha*D2R,-e.gamma*D2R,'YXZ'); const q=(cam.gq||new THREE.Quaternion()).setFromEuler(tmpE); q.multiply(q1); q.multiply(tmpQ.setFromAxisAngle(zee,-orient));
  if(!cam.gq){ tmpE.setFromQuaternion(q,'YXZ'); cam.gyOff=cam.yaw-tmpE.y; } cam.gq=q; }
async function startGyro(){ try{ if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){ const r=await DeviceOrientationEvent.requestPermission(); if(r!=='granted') throw 0; } }catch(e){ toast('Motion access was refused.'); return false; }
  addEventListener('deviceorientation',onOri); st.ctl='gyro'; cam.gq=null; setTimeout(()=>{ if(!gyroSeen&&st.ctl==='gyro'){ st.ctl='touch'; renderMode(); toast('No gyro inside the Claude viewer. Use the hosted link for gyro. Hand shake still works here.',4200); } },1500); return true; }
function stopGyro(){ if(cam.gq){ tmpE.setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(YA,cam.gyOff).multiply(cam.gq),'YXZ'); cam.yaw=cam.yawT=tmpE.y; cam.pitch=cam.pitchT=tmpE.x; } cam.gq=null; cam.gs=null; st.ctl='touch'; }

/* ---------- AR (WebXR, Android Chrome) ---------- */
let xrSess=null, arSupported=false, walkS=1; const WALKS=[1,2,3,5,6,8,12,16]; if(navigator.xr&&navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-ar').then(v=>{arSupported=v;}).catch(()=>{});
async function startAR(){ try{ xrSess=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local-floor'],optionalFeatures:['dom-overlay'],domOverlay:{root:$('#ui')}}); }catch(e){ toast('Walk mode could not start. It needs Chrome on Android with Google Play Services for AR installed.',5000); return false; }
  renderer.xr.enabled=true; renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(xrSess);
  const S=walkS=SHOTS[st.shot].ar; rig.scale.setScalar(S); rig.quaternion.setFromAxisAngle(YA,cam.yaw); rig.position.copy(cam.pos).add(new THREE.Vector3(0,-1.4*S,0));
  st.ctl='ar'; const wb=$('#bWalk'); if(wb){ wb.style.display=''; wb.textContent='Walk '+walkS+'×'; } toast('Walk mode: step around to move the camera. 1 m in your room = '+walkS+' m in the set. Stick still flies.',5000);
  xrSess.addEventListener('end',()=>{ const wb=$('#bWalk'); if(wb) wb.style.display='none'; const xc=renderer.xr.getCamera(); xc.matrixWorld.decompose(cam.pos,tmpQ,tmpV); tmpE.setFromQuaternion(tmpQ,'YXZ'); cam.yaw=cam.yawT=tmpE.y; cam.pitch=cam.pitchT=tmpE.x; renderer.xr.enabled=false; xrSess=null; rig.position.set(0,0,0); rig.quaternion.identity(); rig.scale.setScalar(1); st.ctl='touch'; renderMode(); layout(); });
  return true; }
function setWalkScale(S){ walkS=S; if(!xrSess) return; const xc=renderer.xr.getCamera(); const wp=new THREE.Vector3().setFromMatrixPosition(xc.matrixWorld); rig.updateMatrixWorld(); const loc=rig.worldToLocal(wp.clone()); rig.scale.setScalar(S); rig.updateMatrixWorld(); const now=rig.localToWorld(loc.clone()); rig.position.add(wp.sub(now)); }
function moveRigAR(dt){ const s=SHOTS[st.shot].speed*st.spd*dt; const f=-joy.y, r=joy.x, u=upHeld; if(!f&&!r&&!u) return; tmpE.setFromQuaternion(rig.quaternion,'YXZ'); const yaw=tmpE.y; rig.position.x+=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*s; rig.position.z+=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*s; rig.position.y+=u*s*.7; }

/* ---------- recording ---------- */
function recPress(){ if(st.mode==='rec'){ finishRec(true); return; } if(st.mode==='count'){ st.mode='stage'; $('#count').textContent=''; return; } if(st.mode!=='stage') toStage(); st.mode='count'; st.countT=3; st.rt=0; focus0=null; }
function finishRec(early){ const r=st.rec; st.rec=null; st.mode='stage'; $('#rec').classList.remove('live'); $('#frame').classList.remove('rec');
  if(!r||r.frames.length<5){ toast('Take too short.'); return; }
  const n=takes.filter(t=>t.shot===st.shot).length+1; const tk={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),shot:st.shot,name:SHOTS[st.shot].name+' take '+n,created:Date.now(),asp:st.asp,frames:r.frames};
  takes.push(tk); if(!cutPick[st.shot]) cutPick[st.shot]=tk.id; persist(); dbSave(tk); dbCut(); renderTakes(); toast((early?'Stopped. ':'')+'Saved '+tk.name+'. Open Takes to watch or render it.'); st.rt=0; }
function recordFrame(c){ const r=st.rec; const R=v=>Math.round(v*1e4)/1e4; r.frames.push([R(st.rt),R(c.p.x),R(c.p.y),R(c.p.z),R(c.q.x),R(c.q.y),R(c.q.z),R(c.q.w),R(c.fov)]); }

