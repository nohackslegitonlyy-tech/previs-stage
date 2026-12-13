/* ---------- playback of takes, the cut, and video render ---------- */
function toStage(){ st.mode='stage'; st.take=null; renderScrub(); $('#frame').classList.remove('rec'); }
function viewTake(tk){ closeDrawer(); setShot(tk.shot); st.mode='take'; st.take=tk; st.rt=0; st.playing=true; renderScrub(); toast('Watching '+tk.name+'. Tap Reset to go back to free camera.'); }
function playCut(){ closeDrawer(); st.mode='cut'; st.cutT=0; st.playing=true; setCutShot(0); renderScrub(); }
function setCutShot(i){ if(st.cutIdx!==i||!SHOTS[i].g.visible){ SHOTS.forEach((s,j)=>s.g.visible=j===i); SHOTS[i].env(); } st.cutIdx=i; }
function cutLocate(T){ let acc=0; for(let i=0;i<SHOTS.length;i++){ if(T<acc+SHOTS[i].dur||i===SHOTS.length-1) return [i,Math.min(T-acc,SHOTS[i].dur)]; acc+=SHOTS[i].dur; } }
function cutCamPose(i,rt){ const id=cutPick[i]; const tk=id&&takes.find(t=>t.id===id); return tk?takePose(tk,rt):defPose(i,rt); }
async function renderVideo(kind,tk){ if(st.rendering) return; closeDrawer();
  const mimes=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']; const mime=mimes.find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
  if(!mime||!canvas.captureStream){ toast('This browser cannot record video. Save the camera data instead.'); return; }
  const asp=kind==='cut'?st.asp:(tk.asp||st.asp); const [w,h]=RES[asp]; st.rendering={kind,tk,asp,t:0,len:kind==='cut'?CUT_LEN:SHOTS[tk.shot].dur};
  renderer.setPixelRatio(1); renderer.setSize(w,h,false); if(kind==='cut') setCutShot(0); else setShot(tk.shot);
  st.mode='render'; st.playing=true; const stream=canvas.captureStream(30); const recd=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:14e6}); const chunks=[]; recd.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const done=new Promise(r=>recd.onstop=r); $('#count').textContent='●'; $('#count').style.fontSize='40px'; showMsgOverlay('Rendering… keep this tab open');
  await new Promise(r=>requestAnimationFrame(r)); recd.start(250); st.rendering.recd=recd; st.rendering.t0=performance.now();
  await done; const ext=mime.includes('mp4')?'mp4':'webm'; const blob=new Blob(chunks,{type:mime.split(';')[0]});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); const r=st.rendering; st.rendering=null; $('#count').textContent=''; $('#count').style.fontSize=''; layout(); st.mode='stage'; setShot(kind==='cut'?0:tk.shot);
  const name=(kind==='cut'?'action-previs-cut':tk.name.replace(/\s+/g,'-').toLowerCase())+'.'+ext;
  openModal(blob,name,kind==='cut'?{cut:true}:tk,`${kind==='cut'?'The 15 second cut':tk.name} · ${w}×${h} · ${ext.toUpperCase()}`); }
let msgEl=null; function showMsgOverlay(t){ toast(t,4000); }

/* ---------- main loop ---------- */
let last=performance.now();
function frame(now){ const dt=Math.min(.05,(now-last)/1000); last=now; tick(dt); }
function tick(dt){
  const R=st.rendering;
  if(R){ const T=(performance.now()-R.t0)/1000; if(T>=R.len+.05){ if(R.recd.state==='recording') R.recd.stop(); }
    const tt=Math.min(T,R.len); let si, rt; if(R.kind==='cut'){ [si,rt]=cutLocate(tt); setCutShot(si); } else { si=R.tk.shot; rt=tt; }
    const s=SHOTS[si]; s.update(s.map(rt),rt); const c=R.kind==='cut'?cutCamPose(si,rt):takePose(R.tk,rt); applyPose(c,RES[R.asp][0]/RES[R.asp][1]); renderer.render(scene,camera); updHud(si,rt,true); return; }
  const S=SHOTS[st.shot];
  if(st.mode==='count'){ st.countT-=dt; $('#count').textContent=Math.ceil(st.countT); if(st.countT<=0){ $('#count').textContent=''; st.mode='rec'; st.rt=0; st.rec={frames:[]}; $('#rec').classList.add('live'); $('#frame').classList.add('rec'); } }
  else if(st.mode==='rec'){ st.rt+=dt; if(st.rt>=S.dur){ st.rt=S.dur; } }
  else if(st.mode==='cut'){ if(st.playing) st.cutT+=dt*st.rate; if(st.cutT>=CUT_LEN) st.cutT=0; }
  else if(st.playing){ st.rt+=dt*st.rate; if(st.rt>=S.dur) st.rt=0; }
  clk+=dt; { const k=1-Math.exp(-dt*9); cam.yaw+=(cam.yawT-cam.yaw)*k; cam.pitch+=(cam.pitchT-cam.pitch)*k; if(cam.gq){ if(!cam.gs) cam.gs=cam.gq.clone(); else cam.gs.slerp(cam.gq,1-Math.exp(-dt*18)); } }
  if(st.ctl==='ar') moveRigAR(dt); else moveCam(dt);
  let si=st.shot, rt=st.rt; if(st.mode==='cut'){ [si,rt]=cutLocate(st.cutT); setCutShot(si); }
  const s=SHOTS[si]; s.update(s.map(rt),rt);
  if(st.ctl==='ar'&&renderer.xr.isPresenting){ renderer.render(scene,camera); if(st.mode==='rec'){ const xc=renderer.xr.getCamera(); const p=new THREE.Vector3(), q=new THREE.Quaternion(); xc.matrixWorld.decompose(p,q,tmpV); const pm=(xc.cameras&&xc.cameras[0]?xc.cameras[0]:xc).projectionMatrix; const fv=2*Math.atan(1/pm.elements[5]); recordFrame({p,q,fov:2*Math.atan(Math.tan(fv/2)*frameH/Hh)/D2R}); } }
  else { let c; if(st.mode==='take') c=takePose(st.take,rt); else if(st.mode==='cut') c=cutCamPose(si,rt); else c=userCamPose();
    // keep the frame guide WYSIWYG: widen the screen fov so the guide shows exactly the recorded vertical fov
    const fovScreen=2*Math.atan(Math.tan(c.fov*D2R/2)*Hh/frameH)/D2R; const off=((st.fy+frameH/2)-Hh/2)/Hh*2; camera.position.copy(c.p); camera.quaternion.copy(c.q); camera.fov=fovScreen; camera.aspect=W/Hh; camera.updateProjectionMatrix();
    if(off) { camera.projectionMatrix.elements[9]=off; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
    renderer.render(scene,camera); if(st.mode==='rec') recordFrame(c); }
  if(st.mode==='rec'&&st.rt>=S.dur) finishRec(false);
  updHud(si,rt,false); updScrub(si,rt);
}

/* ---------- UI ---------- */
const toastEl=$('#toast'); let tto; function toast(t,ms=2600){ toastEl.textContent=t; toastEl.classList.add('show'); clearTimeout(tto); tto=setTimeout(()=>toastEl.classList.remove('show'),ms); }
function renderTabs(){ $('#tabs').innerHTML=SHOTS.map((s,i)=>`<button data-i="${i}" class="${st.mode!=='cut'&&i===st.shot?'on':''}"><span>${i+1}</span>${s.name}</button>`).join('')+`<button data-i="cut" class="${st.mode==='cut'?'on':''}"><span>▶</span>Cut</button>`; }
$('#tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(st.mode==='rec'||st.mode==='count') return toast('Finish the take first.'); if(b.dataset.i==='cut') return playCut(); st.mode='stage'; st.take=null; setShot(+b.dataset.i); st.playing=true; });
let hudKey=''; function updHud(si,rt,rend){ const S=SHOTS[si]; const slow=S.slow&&rt>S.slow[0]&&rt<S.slow[1]; const k=`${si}|${rt.toFixed(2)}|${st.mode}|${slow}`; if(k===hudKey) return; hudKey=k;
  const tag=st.mode==='rec'?'<b>● REC</b>':st.mode==='take'?'TAKE':st.mode==='cut'?'CUT':rend?'RENDER':''; $('#hud').innerHTML=`${tag} <span>${si+1} · ${S.name}</span><span>${rt.toFixed(2)}s / ${S.dur.toFixed(1)}s</span>${slow?'<span class="slo">SLOW-MO</span>':''}`; }
function renderScrub(){ const el=$('#scrub'); [...el.querySelectorAll('.slow,.cutmk')].forEach(n=>n.remove());
  if(st.mode==='cut'){ let acc=0; SHOTS.forEach((s,i)=>{ if(i){ const m=document.createElement('div'); m.className='cutmk'; m.style.left=acc/CUT_LEN*100+'%'; el.appendChild(m);} acc+=s.dur; }); }
  else { const S=SHOTS[st.shot]; if(S.slow){ const m=document.createElement('div'); m.className='slow'; m.style.left=S.slow[0]/S.dur*100+'%'; m.style.width=(S.slow[1]-S.slow[0])/S.dur*100+'%'; el.prepend(m);} } }
function updScrub(si,rt){ const u=st.mode==='cut'?st.cutT/CUT_LEN:rt/SHOTS[si].dur; $('#scrub .fill').style.width=u*100+'%'; $('#scrub .head').style.left=`calc(${u*100}% - 1px)`; $('#scrub .lab').textContent=st.mode==='cut'?`${st.cutT.toFixed(1)} / ${CUT_LEN.toFixed(0)}s`:''; }
const scrub=$('#scrub'); let scrubbing=false; const scrubTo=e=>{ const r=scrub.getBoundingClientRect(); const u=clamp((e.clientX-r.left)/r.width,0,1); if(st.mode==='cut') st.cutT=u*CUT_LEN; else st.rt=u*SHOTS[st.shot].dur; };
scrub.addEventListener('pointerdown',e=>{ if(st.mode==='rec'||st.mode==='count') return; scrubbing=true; scrub.setPointerCapture(e.pointerId); st.playing=false; syncPlay(); scrubTo(e); });
scrub.addEventListener('pointermove',e=>{ if(scrubbing) scrubTo(e); }); scrub.addEventListener('pointerup',()=>scrubbing=false);
function togglePlay(){ st.playing=!st.playing; syncPlay(); } function syncPlay(){ $('#bPlay').textContent=st.playing?'❚❚':'▶'; }
$('#bPlay').onclick=togglePlay;
const RATES=[1,.5,.25]; $('#bRate').onclick=()=>{ st.rate=RATES[(RATES.indexOf(st.rate)+1)%RATES.length]; $('#bRate').textContent=st.rate+'×'; toast(st.rate<1?'Rehearsal speed. Recording always runs at real speed.':'Real speed'); };
const SPDS=[1,2,4,.5,.25]; $('#bSpd').onclick=()=>{ st.spd=SPDS[(SPDS.indexOf(st.spd)+1)%SPDS.length]; $('#bSpd').textContent=st.spd+'×'; };
$('#bFollow').onclick=()=>{ st.follow=!st.follow; focus0=null; $('#bFollow').classList.toggle('on',st.follow); toast(st.follow?'Camera rides with the hero':'Camera stays put'); };
$('#bReset').onclick=()=>{ if(st.mode==='take'||st.mode==='cut'){ toStage(); setShot(st.mode==='cut'?st.cutIdx:st.shot); } resetCam(); };
$('#rec').onclick=recPress;
const SHK=['off','light','heavy']; $('#bShake').onclick=()=>{ cam.shake=(cam.shake+1)%3; $('#bShake').textContent='Hand: '+SHK[cam.shake]; toast(cam.shake?'Handheld shake '+SHK[cam.shake]+'. It is baked into your takes.':'Locked-off camera'); };
const ASPS=Object.keys(ASP); $('#bAsp').onclick=()=>{ st.asp=ASPS[(ASPS.indexOf(st.asp)+1)%ASPS.length]; $('#bAsp').textContent=st.asp; layout(); };
function renderMode(){ $('#bMode').textContent={touch:'Touch',gyro:'Gyro',ar:'Walk'}[st.ctl]; }
{ const b=document.createElement('button'); b.id='bWalk'; b.style.display='none'; b.title='Walk scale'; document.querySelectorAll('#right .row')[1].appendChild(b); b.onclick=()=>{ setWalkScale(WALKS[(WALKS.indexOf(walkS)+1)%WALKS.length]); b.textContent='Walk '+walkS+'×'; toast('1 m in your room = '+walkS+' m in the set'); }; }
$('#bMode').onclick=async()=>{ if(st.ctl==='touch'){ if(await startGyro()){ toast('Gyro on. Point the phone to look. Drag to pan. Tap again for Walk mode, where stepping moves you.',4000); } }
  else if(st.ctl==='gyro'){ stopGyro(); if(arSupported){ await startAR(); } else toast(navigator.xr?'Walk mode needs Google Play Services for AR (free on the Play Store) in Chrome on Android. Back to touch.':'Walk mode needs Chrome on Android. Back to touch.',5000); }
  else if(st.ctl==='ar'&&xrSess){ xrSess.end(); } renderMode(); };
$('#bHelp').onclick=()=>$('#help').classList.add('open'); $('#help').addEventListener('click',e=>{ if(e.target.id==='help') $('#hClose').click(); }); $('#hX').onclick=()=>$('#hClose').click(); $('#hClose').onclick=()=>{ $('#help').classList.remove('open'); try{localStorage.setItem(LS+'_help','1');}catch(e){} };
const drawer=$('#drawer'); function closeDrawer(){ drawer.classList.remove('open'); }
$('#bTakes').onclick=()=>{ renderTakes(); drawer.classList.add('open'); }; $('#bClose').onclick=closeDrawer;
$('#bPlayCut').onclick=playCut; $('#bRenderCut').onclick=()=>renderVideo('cut');
function renderTakes(){ $('#dSub').textContent=`${takes.length} take${takes.length===1?'':'s'}. The cut uses the starred take per shot, or Claude's camera.`;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  $('#tk').innerHTML=SHOTS.map((s,i)=>{ const ts=takes.filter(t=>t.shot===i); return `<div style="font-weight:600;margin-top:6px">${i+1} · ${s.name} <small style="color:var(--dim);font-weight:400">${cutPick[i]?'':'· cut uses Claude cam'}</small></div>`+(ts.length?ts.map(t=>`<div class="take ${cutPick[i]===t.id?'use':''}"><div class="n">${esc(t.name)}<small>${esc(t.asp||'16:9')} · ${new Date(t.created).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></div><div class="row">
    <button data-a="view" data-id="${esc(t.id)}">Watch</button><button data-a="render" data-id="${esc(t.id)}">Render video</button><button data-a="use" data-id="${esc(t.id)}">${cutPick[i]===t.id?'★ In cut':'Use in cut'}</button><button data-a="json" data-id="${esc(t.id)}">Data</button><button data-a="del" data-id="${esc(t.id)}">Delete</button></div></div>`).join(''):`<div style="color:var(--dim);font-size:14px">No takes yet.</div>`); }).join(''); }
$('#tk').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const tk=takes.find(t=>t.id===b.dataset.id); if(!tk) return; const a=b.dataset.a;
  if(a==='view') viewTake(tk); else if(a==='render') renderVideo('take',tk);
  else if(a==='use'){ cutPick[tk.shot]=cutPick[tk.shot]===tk.id?undefined:tk.id; persist(); dbCut(); renderTakes(); }
  else if(a==='json') saveFile(tk.name.replace(/\s+/g,'-').toLowerCase()+'-camera.json',new Blob([JSON.stringify(tk)],{type:'application/json'}));
  else if(a==='del'){ if(b.dataset.sure){ takes=takes.filter(t=>t.id!==tk.id); if(cutPick[tk.shot]===tk.id) delete cutPick[tk.shot]; persist(); dbDel(tk.id); dbCut(); renderTakes(); } else { b.dataset.sure=1; b.textContent='Tap to confirm'; } } });
let mBlob=null,mName='',mData=null; function openModal(blob,name,data,msg){ mBlob=blob; mName=name; mData=data; $('#mMsg').textContent=msg; const v=$('#mVid'); v.src=URL.createObjectURL(blob); $('#modal').classList.add('open'); v.play().catch(()=>{}); }
$('#mClose').onclick=()=>{ $('#modal').classList.remove('open'); $('#mVid').pause(); };
$('#mSave').onclick=()=>saveFile(mName,mBlob);
$('#mJson').onclick=()=>{ const d=mData&&mData.cut?{cut:SHOTS.map((s,i)=>({shot:i,name:s.name,dur:s.dur,take:takes.find(t=>t.id===cutPick[i])||null}))}:mData; saveFile(mName.replace(/\.\w+$/,'')+'-camera.json',new Blob([JSON.stringify(d)],{type:'application/json'})); };

/* ---------- start ---------- */
renderTabs(); layout(); setShot(0); syncPlay(); renderMode(); $('#load').remove();
try{ if(!localStorage.getItem(LS+'_help')) $('#help').classList.add('open'); }catch(e){ $('#help').classList.add('open'); }
if(TEST){ window.__T={ SHOTS, setShot, st, cam, render:(si,a,c)=>{ SHOTS.forEach((s,j)=>s.g.visible=j===si); SHOTS[si].env(); const S=SHOTS[si]; S.update(a,a); const pc=c? (()=>{ const p=new THREE.Vector3(...c.p); return {p,q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p,new THREE.Vector3(...c.t),YA)),fov:mmToFov(c.mm||35)}; })() : defPose(si,a); applyPose(pc,W/Hh); renderer.render(scene,camera); }, actors:null, tick }; $('#help').classList.remove('open'); }
else renderer.setAnimationLoop(frame);
}