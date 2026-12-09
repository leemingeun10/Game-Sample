/* SAMPLE — 엔딩 연출 E1·E5 */
// ---- E1: 천장이 열리고 기계 팔에 끌려감 → 14일 생존 샘플 보관함(유리병 속 뇌) ----
const claw = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0x4a4f55, metalness: 0.8, roughness: 0.35 });
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,3,10), m); arm.position.y = 1.5; claw.add(arm);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.12,0.14,12), m); claw.add(hub); claw.userData.f = [];
  for (let k=0;k<3;k++) { const f = new THREE.Group(), seg = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.42,0.06), m); seg.position.y = -0.21; f.add(seg); f.rotation.y = k*Math.PI*2/3; f.position.set(Math.cos(k*Math.PI*2/3)*0.12, -0.05, Math.sin(k*Math.PI*2/3)*0.12); claw.add(f); claw.userData.f.push(seg); }
  claw.position.set(-0.1, 6, 0.5); claw.visible = false; scene.add(claw); }
function applyClawModel(){ const m = ASSET.mesh('claw'); m.position.y = -0.55; claw.add(m); /* Meshy 집게: 코드 손가락은 숨기고 움직임 값만 유지 */
  claw.children.forEach((c, i) => { if (i > 0 && c !== m) c.visible = false; }); }
const skyLight = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: 0xf2f6ff })); skyLight.rotation.x = Math.PI/2; skyLight.position.set(0, 3.4, 0); skyLight.visible = false; scene.add(skyLight); // 천장 너머의 밝은 빛
const skyLamp = new THREE.PointLight(0xffffff, 0, 8, 1.2); skyLamp.position.set(0, 2.9, 0.3); scene.add(skyLamp);
const jarScene = new THREE.Scene(); jarScene.background = new THREE.Color(0x0c1218); jarScene.fog = new THREE.Fog(0x0c1218, 4, 18);
let jarRig = null, myJar = null, jarList = [];
function brainMesh(){ const m = ASSET.mesh('brain'); if (m) { const g = new THREE.Group(); m.position.y = -0.09; g.add(m); return g; } /* Meshy 뇌 (중심 맞춤) */
  return brainShape(); }
function brainShape(){ const g = new THREE.IcosahedronGeometry(0.14, 3), p = g.attributes.position, v = new THREE.Vector3();
  for (let i=0;i<p.count;i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.08*Math.sin(v.x*60)*Math.sin(v.y*50) + 0.05*Math.sin(v.z*70); v.multiplyScalar(n); v.y *= 0.8; v.x *= 1.15; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe0a3a8, roughness: 0.55 })); }
function makeJar(label, mine){ const g = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ color: 0x9fd8e8, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1 });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.5,20), new THREE.MeshStandardMaterial({ color: 0x3fa7c4, transparent: true, opacity: 0.25 })); liquid.position.y = 0.34; g.add(liquid);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.6,20,1,true), glass); jar.position.y = 0.36; g.add(jar);
  const b = brainMesh(); b.position.y = 0.36; g.add(b); g.userData.brain = b;
  const base = ASSET.mesh('jarbase') || new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.28,0.1,20), new THREE.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.6 })); if (!ASSET.mesh('jarbase')) base.position.y = 0.03; else { base.position.y = -0.02; base.scale.y = 0.4; } g.add(base); /* Meshy 받침, 유리는 코드 */
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.24,0.06,20), new THREE.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.6 })); cap.position.y = 0.69; g.add(cap);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.6,6), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); tube.position.set(0.1, 1.0, 0); g.add(tube); // 생존 장치 연결관
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.02,6,4), new THREE.MeshBasicMaterial({ color: mine ? 0x7fdc8a : 0x3f9f5a })); led.position.set(0, 0.06, 0.27); g.add(led);
  if (label) { const ln = label.split('\n'), H = ln.length > 1 ? 100 : 64, c = document.createElement('canvas'); c.width = 256; c.height = H; const x = c.getContext('2d'); x.fillStyle = ln.length > 1 ? '#d8d2bf' : '#e8e2cf'; x.fillRect(0,0,256,H); x.fillStyle = '#222'; x.font = 'bold 26px monospace'; x.fillText(ln[0], 14, 40);
    if (ln[1]) { x.fillStyle = '#8a2a22'; x.font = 'bold 22px monospace'; x.fillText(ln[1], 14, 80); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3*H/256), new THREE.MeshBasicMaterial({ map: t })); tag.position.set(0, 0.1 + (H - 64)/512, 0.285); g.add(tag); }
  return g; }
function buildJarRoom(code){ if (jarRig) jarScene.remove(jarRig); jarList = []; jarRig = new THREE.Group(); jarScene.add(jarRig);
  const prev = brainRecords().filter(r => r.n !== S.sample).slice(-CONFIG.records.show).reverse(), PK = [-1, 1, -2, 2, -3]; S.prevN = prev.length; /* 지난 회차: 내 자리 바로 옆에 최대 5개 */
  jarRig.add(new THREE.HemisphereLight(0xcfe6ff, 0x202428, 1.1)); const key = new THREE.SpotLight(0xffffff, 30, 12, 0.5, 0.5); key.position.set(0.5, 3.5, 3); key.target.position.set(0, 1.1, 0); jarRig.add(key, key.target);
  const shelfM = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.6, roughness: 0.4 });
  for (let row=0; row<4; row++) { const z = -row*1.4; // 선반 줄
    for (let lvl=0; lvl<3; lvl++) { const sh = new THREE.Mesh(new THREE.BoxGeometry(9, 0.05, 0.7), shelfM); sh.position.set(0, 0.3 + lvl*0.9, z - 0.2); jarRig.add(sh);
      for (let k=-6; k<=6; k++) { if (row === 0 && lvl === 1 && k === 0) continue; const pi = row === 0 && lvl === 1 ? PK.indexOf(k) : -1, pr = pi >= 0 && pi < prev.length ? prev[pi] : null;
        const j = pr ? makeJar(`SAMPLE #${pad(pr.n,4)}\n이전 회차`, false) : makeJar(null, false); if (pr) j.userData.prev = true; j.position.set(k*0.6, 0.33 + lvl*0.9, z - 0.2); jarRig.add(j); jarList.push(j); } } }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,12,8), shelfM); pipe.rotation.z = Math.PI/2; pipe.position.set(0, 3.1, -0.2); jarRig.add(pipe);
  myJar = makeJar(`SAMPLE #${sno()}`, true); myJar.position.set(0, 1.23, 1.4); jarRig.add(myJar); }
function startE1(code){ S.mode = 'e1'; S.e1code = code; S.timer = 0; $games.style.display = 'none'; closeTablet();
  say(code === 'E5' ? `${AIs} 마지막 테스트 통과. 목표치 도달.\n${AIs} 모든 샘플들의 진행을 종료합니다.` : code === 'E3' ? `${AIs} 마지막 테스트 실패.\n${AIs} 샘플을 LV 10으로 분류해 보관합니다.` : `${AIs} 실험 기간이 종료되었습니다.`);
  claw.visible = true; buildJarRoom(code); if (code === 'E5' || code === 'E3') { if (!warehouse) buildWarehouse(); if (!e5Fx) buildE5Fx(); myJar.visible = false; } }
function resetE1(){ S.inVault = S.inWare = S.dump = false; resetE5Fx(); cube.visible = press.visible = pressBase.visible = true; if (warehouse && warehouse.userData.spots) { const W = warehouse.userData, M = new THREE.Matrix4(); W.spots.forEach(([x,z], i) => { M.makeTranslation(x, 1.1, z); W.boxes.setMatrixAt(i, M); }); W.boxes.instanceMatrix.needsUpdate = true; W.spots.forEach(([x,z], i) => { M.makeTranslation(x + 0.6, 2.25, z + 0.6); W.leds.setMatrixAt(i, M); }); W.leds.instanceMatrix.needsUpdate = true; W.leds.visible = true; }
  skyLight.visible = false; skyLamp.intensity = 0; claw.visible = false; claw.position.set(-0.1, 6, 0.5); ceiling.position.x = 0; lamp.intensity = 6; S.inJar = false; document.getElementById('fade').style.opacity = 0; document.getElementById('endTxt').style.display = 'none'; }
function stepE1(dt){ const A = CONFIG.e1Anim, t = S.timer, t1 = A.open, t2 = t1 + A.claw, t3 = t2 + A.grab, t4 = t3 + A.lift, t5 = t4 + A.store, t6 = t5 + (S.prevN ? A.recs : 0) + A.pull, fade = document.getElementById('fade');
  skyLight.visible = !S.inJar; skyLamp.intensity = Math.min(1, t/t1)*14;
  if (t < t1) { ceiling.position.x = (t/t1) * 2.4; lamp.intensity = 6 + t*6; }                    // 천장이 열림
  else if (t < t2) claw.position.y = 6 - (6 - 2.05)*Math.min(1, (t - t1)/A.claw);                 // 기계 팔 하강
  else if (t < t3) claw.userData.f.forEach(f => f.parent.rotation.x = -0.5*(t - t2)/A.grab);        // 움켜쥠
  else if (t < t4) { const k = (t - t3)/A.lift; claw.position.y = 2.05 + k*2.5; fade.style.background = '#fff'; fade.style.opacity = Math.max(0, (k - 0.4)/0.6); } // 끌려 올라감
  else if (S.e1code === 'E5' || S.e1code === 'E3') stepE5(t - t4, fade, dt);
  else if (t < t6) { if (!S.inJar) { S.inJar = true; fade.style.opacity = 1; }
    const k = clamp((t - t4)/A.store, 0, 1); fade.style.opacity = Math.max(0, 1 - (t - t4)/0.8); myJar.position.z = lerp(1.4, -0.2, k*k*(3-2*k)); // 보관함에 들어감
    } /* 2026-12-07: 보관함 나레이션 삭제 */
  else { document.getElementById('endTxt').style.display = 'none'; S.inJar = false; finish(S.e1code); } }
function e1Cam(){ const A = CONFIG.e1Anim, t = S.timer - (A.open + A.claw + A.grab + A.lift), R = S.prevN ? A.recs : 0, sm = k => k*k*(3-2*k);
  const P0 = new THREE.Vector3(0.15, 1.55, 2.3), L0 = new THREE.Vector3(0, 1.45, myJar ? myJar.position.z*0.5 : 0), PF = new THREE.Vector3(2.2, 2.6, 5.8), LF = new THREE.Vector3(0, 1.3, -0.1);
  const span = Math.min(2, S.prevN) * 0.6 + 0.3, sx = s => lerp(-span, span, s); /* 지난 회차 병들을 가까이 훑음 */
  let P = P0, L = L0;
  if (R && t > A.store) { const k = clamp((t - A.store)/R, 0, 1), a = sm(clamp(k/0.3, 0, 1)), s = sm(clamp((k - 0.15)/0.85, 0, 1));
    const PS = new THREE.Vector3(sx(s), 1.32, 0.85), LS = new THREE.Vector3(sx(s), 1.26, -0.2); P = P0.clone().lerp(PS, a); L = L0.clone().lerp(LS, a); }
  if (t > A.store + R) { const k = sm(clamp((t - A.store - R)/A.pull, 0, 1)), PB = R ? new THREE.Vector3(sx(1), 1.32, 0.85) : P0, LB = R ? new THREE.Vector3(sx(1), 1.26, -0.2) : L0; P = PB.clone().lerp(PF, k); L = LB.clone().lerp(LF, k); }
  jarCam.position.copy(P); jarCam.lookAt(L); if (myJar) myJar.userData.brain.rotation.y += 0.004; }
const jarCam = new THREE.PerspectiveCamera(50, 1, 0.05, 50);
// ---- E5/E3: 모든 샘플 폐기(압착 파도) → 마지막 테스트 통과 LV 11 병(E5) / 실패 LV 10 병들 사이(E3) ----
let e5Fx = null; /* 압착판·파편 인스턴스 (E5 때만 생성) */
function buildE5Fx(){ const W = warehouse.userData, E = CONFIG.e5Anim, n = W.spots.length;
  const pa = ASSET.cache.press, plates = pa ? new THREE.InstancedMesh(pa.geo.clone().scale(2.7/2.05, 2.7/2.05, 2.7/2.05).translate(0, -pa.dims.y*2.7/2.05/2, 0), pa.mat, n) : new THREE.InstancedMesh(new THREE.BoxGeometry(2.7, 0.45, 2.7), new THREE.MeshStandardMaterial({ color: 0x6a5a2a, metalness: 0.7, roughness: 0.35 }), n); /* Meshy 프레스판 */
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6), new THREE.MeshStandardMaterial({ color: 0x55595e, metalness: 0.8 }), n);
  const maxD = Math.max(...W.spots.map(([x,z]) => Math.hypot(x, z)));
  const delay = W.spots.map(([x,z]) => 0.3 + Math.hypot(x, z)/maxD*E.wave + (rng()-0.5)*0.12); /* 가운데(내 박스 자리)에서 바깥으로 퍼지는 파도 */
  const near = W.spots.map(([x,z]) => Math.hypot(x, z) < E.nearShard); /* 가까운 박스만 파편 (성능) */
  const shardMax = near.filter(Boolean).length * E.shardsPer;
  const sh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x8c9196, metalness: 0.5, roughness: 0.5 }), Math.max(1, shardMax)); sh.count = 0;
  warehouse.add(plates, rods, sh); e5Fx = { plates, rods, sh, delay, near, done: W.spots.map(() => false), parts: [], lastHit: -9, shake: 0 }; resetE5Fx(); }
function resetE5Fx(){ if (!e5Fx) return; const W = warehouse.userData, M = new THREE.Matrix4();
  W.spots.forEach(([x,z], i) => { M.makeTranslation(x, 11.2, z); e5Fx.plates.setMatrixAt(i, M); M.makeScale(1, 8, 1).setPosition(x, 15.4, z); e5Fx.rods.setMatrixAt(i, M); });
  e5Fx.plates.instanceMatrix.needsUpdate = e5Fx.rods.instanceMatrix.needsUpdate = true; e5Fx.done.fill(false); e5Fx.parts = []; e5Fx.sh.count = 0; e5Fx.plates.visible = e5Fx.rods.visible = false; }
function stepCrushWave(t, dt){ const W = warehouse.userData, E = CONFIG.e5Anim, F = e5Fx, M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  F.plates.visible = F.rods.visible = true; let hits = 0;
  W.spots.forEach(([x,z], i) => { const p = t - F.delay[i]; let py = 11.2, h = 2.2;
    if (p > 0) { if (p < E.drop) py = 11.2 - (11.2 - 2.42)*Math.pow(p/E.drop, 2.2);
      else { const k = Math.min(1, (p - E.drop)/E.squash); h = 2.2*(1 - 0.88*Math.pow(k, 0.6)); py = h + 0.22;
        if (!F.done[i]) { F.done[i] = true; hits++; M.makeScale(0, 0, 0); W.leds.setMatrixAt(i, M);
          if (F.near[i]) for (let s=0; s<E.shardsPer; s++) { const a = rng()*Math.PI*2, sp = 2 + rng()*5;
            F.parts.push({ p: new THREE.Vector3(x + Math.cos(a)*1.2, 0.3 + rng()*0.5, z + Math.sin(a)*1.2), v: new THREE.Vector3(Math.cos(a)*sp, 1 + rng()*4, Math.sin(a)*sp), r: new THREE.Euler(rng()*6, rng()*6, rng()*6), w: rng()*10, s: 0.06 + rng()*0.25 }); } } } }
    M.compose(v.set(x, h/2, z), q, sc.set(1 + 0.18*(1 - h/2.2)/0.88, h/2.2, 1 + 0.18*(1 - h/2.2)/0.88)); W.boxes.setMatrixAt(i, M);
    M.makeTranslation(x, py, z); F.plates.setMatrixAt(i, M); M.makeScale(1, 20 - py, 1).setPosition(x, py + (20 - py)/2, z); F.rods.setMatrixAt(i, M); });
  W.boxes.instanceMatrix.needsUpdate = F.plates.instanceMatrix.needsUpdate = F.rods.instanceMatrix.needsUpdate = W.leds.instanceMatrix.needsUpdate = true;
  if (hits) { F.shake = Math.min(0.9, F.shake + 0.02*hits + 0.15); if (t - F.lastHit > 0.35) { F.lastHit = t; crunch(CONFIG.e5CrushVol, 700); } }
  F.shake = Math.max(0, F.shake - dt*0.6);
  F.parts.forEach((s, i) => { s.v.y -= 9.8*dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w*dt; s.r.y += s.w*dt*0.7;
    if (s.p.y < s.s/2) { s.p.y = s.s/2; s.v.y *= -0.3; s.v.x *= 0.7; s.v.z *= 0.7; s.w *= 0.6; }
    M.compose(s.p, q.setFromEuler(s.r), sc.set(s.s, s.s*0.5, s.s)); F.sh.setMatrixAt(i, M); });
  F.sh.count = F.parts.length; F.sh.instanceMatrix.needsUpdate = true; }
// 반출실: 컨베이어 + PROJECT G 캡슐
const vaultScene = new THREE.Scene(), vaultCam = new THREE.PerspectiveCamera(45, 1, 0.05, 80); let vaultRig = null, capsule = null, beltTex = null, shutter = null;
/* buildVault(컨베이어 반출) 삭제 2026-12-09 */
/* 2026-12-09 E5 개편: 압착 파도(모든 샘플 폐기)는 유지, 뇌 반출(컨베이어) 장면 삭제.
   마지막 테스트 결과에 따라 — 통과(E5): 'LV 11' 병 하나만 어둠 속에 / 실패(E3): 'LV 10' 병이 되어 수많은 LV 10 병들 사이에 놓임 */
let e5Room = null;
function buildE5Room(win){ if (e5Room) jarScene.remove(e5Room); e5Room = new THREE.Group(); jarScene.add(e5Room);
  e5Room.add(new THREE.HemisphereLight(0x9fb8d0, 0x07080a, win ? 0.18 : 0.75));
  const sp = new THREE.SpotLight(0xffffff, win ? 45 : 22, 12, win ? 0.28 : 0.5, 0.6); sp.position.set(0, 4.2, 1.6); sp.target.position.set(0, 1.1, -0.2); e5Room.add(sp, sp.target);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.95 })); fl.rotation.x = -Math.PI/2; e5Room.add(fl);
  const mine = makeJar(`SAMPLE #${sno()}\n${win ? 'LV 11' : 'LV 10'}`, true); e5Room.userData.mine = mine; e5Room.add(mine);
  if (win) { mine.position.set(0, 0.9, -0.2); const steel = new THREE.MeshStandardMaterial({ color: 0x3b4047, metalness: 0.8, roughness: 0.35 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.9, 32), steel); ped.position.set(0, 0.45, -0.2); e5Room.add(ped);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 8, 40), new THREE.MeshBasicMaterial({ color: 0x7fdc8a })); ring.rotation.x = Math.PI/2; ring.position.set(0, 0.91, -0.2); e5Room.add(ring); return; }
  mine.position.set(0, 1.23, -0.2);
  const shelfM = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.6, roughness: 0.4 }), glassM = new THREE.MeshStandardMaterial({ color: 0xbfe8f2, transparent: true, opacity: 0.18, roughness: 0.1 }), brainM = new THREE.MeshStandardMaterial({ color: 0xd99a9a, roughness: 0.7 });
  const far = [], used = new Set([S.sample]);
  for (let row = 0; row < 9; row++) { const z = -row*1.4 - 0.2;
    for (let lvl = 0; lvl < 3; lvl++) { const sh = new THREE.Mesh(new THREE.BoxGeometry(26, 0.05, 0.7), shelfM); sh.position.set(0, 0.3 + lvl*0.9, z); e5Room.add(sh);
      for (let k = -21; k <= 21; k++) { if (row === 0 && lvl === 1 && k === 0) continue; const x = k*0.6, y = 0.33 + lvl*0.9;
        if (row < 2 && Math.abs(k) <= 5) { let n; do { n = 100 + Math.floor(Math.random()*9800); } while (used.has(n)); used.add(n); const j = makeJar(`SAMPLE #${pad(n,4)}\nLV 10`, false); j.position.set(x, y, z); e5Room.add(j); } /* 가까운 병은 라벨까지 */
        else far.push([x, y, z]); } } }
  const gI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 12, 1, true), glassM, far.length), bI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), brainM, far.length), M = new THREE.Matrix4();
  far.forEach(([x, y, z], i) => { M.makeTranslation(x, y + 0.36, z); gI.setMatrixAt(i, M); M.makeTranslation(x, y + 0.36, z); bI.setMatrixAt(i, M); }); e5Room.add(gI, bI); }
function stepE5(t, fade, dt){ const el = document.getElementById('endTxt'), E = CONFIG.e5Anim, win = S.e1code === 'E5', T1 = win ? E.crush : 0, T2 = T1 + E.final; /* 실패(E3)는 압착 파도 없이 바로 병 장면 */
  if (t < T1) { if (!S.inWare) { S.inWare = true; S.inJar = false; S.out = true; warehouse.visible = true; cube.visible = press.visible = pressBase.visible = false; outScene.fog = new THREE.Fog(0x3a3e44, 25, 160); outScene.background = new THREE.Color(0x3a3e44); }
    fade.style.opacity = Math.max(0, 1 - t/0.6) + clamp((t - (T1 - 0.6))/0.6, 0, 1); fade.style.background = '#000'; stepCrushWave(t, dt); el.style.display = 'none'; }
  else if (t < T2) { if (!S.inJar) { S.inWare = false; S.out = false; S.inJar = true; fade.style.background = '#000'; if (jarRig) jarRig.visible = false; buildE5Room(win); }
    const tf = t - T1; fade.style.opacity = Math.max(0, 1 - tf/0.8) + clamp((tf - (E.final - 0.8))/0.8, 0, 1); e5Room.userData.mine.userData.brain.rotation.y += 0.005; }
  else { el.style.display = 'none'; S.inJar = false; if (jarRig) jarRig.visible = true; finish(S.e1code); } }
function e5Cam(){ const A = CONFIG.e1Anim, E = CONFIG.e5Anim, t = S.timer - (A.open + A.claw + A.grab + A.lift);
  if (S.inWare) { const k = clamp(t/E.crush, 0, 1), e = k*k*(3-2*k), sh = e5Fx && SET.shake ? e5Fx.shake : 0;
    outCam.position.set(lerp(14, 40, e) + (Math.random()-0.5)*sh, lerp(9, 44, e) + (Math.random()-0.5)*sh, lerp(18, 56, e)); outCam.lookAt(0, lerp(2, 0, e), 0); return outCam; }
  const k = clamp((t - (S.e1code === 'E5' ? E.crush : 0) - 1.2)/(E.final - 2.2), 0, 1), e = k*k*(3-2*k);
  if (S.e1code === 'E5') { jarCam.position.set(lerp(0.1, 0.4, e), lerp(1.2, 1.9, e), lerp(0.75, 5.5, e)); jarCam.lookAt(0, lerp(1.2, 1.0, e), -0.2); } /* 병 하나 → 어둠 속 고립 */
  else { jarCam.position.set(lerp(0.1, 6.5, e), lerp(1.45, 5.2, e), lerp(0.55, 9.5, e)); jarCam.lookAt(lerp(0, -1.5, e), lerp(1.4, 0.9, e), lerp(-0.2, -4, e)); } /* 내 병 → 끝없는 LV 10 병들 */
  return jarCam; }



