/* SAMPLE — room */
// =====================================================================
// 3D 방 + 압착 연출
// =====================================================================
const renderer = new THREE.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050505);
const cam = new THREE.PerspectiveCamera(60, 1, 0.05, 50);
const metal = new THREE.MeshStandardMaterial({color:0x6f7377, metalness:0.6, roughness:0.55});
const darkMetal = new THREE.MeshStandardMaterial({color:0x3a3d40, metalness:0.7, roughness:0.5});
function box(w,h,d,mat,x,y,z,to=scene){ const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat); m.position.set(x,y,z); to.add(m); return m; }
box(2.2,0.02,3,darkMetal,0,0,0);
const ceiling = box(2.2,0.04,3,darkMetal,0,2.2,0);
const WALLS = [box(0.02,2.2,3,metal,-1.1,1.1,0), box(0.02,2.2,3,metal,1.1,1.1,0), box(2.2,2.2,0.02,metal,0,1.1,-1.5), box(2.2,2.2,0.02,metal,0,1.1,1.5)];
const BED = [box(0.8,0.06,1.9,darkMetal,-0.68,0.42,0.45), box(0.76,0.08,1.85,new THREE.MeshStandardMaterial({color:0x8a8a84,roughness:0.95}),-0.68,0.49,0.45)];
for (const [x,z] of [[-1.04,-0.48],[-0.32,-0.48],[-1.04,1.38],[-0.32,1.38]]) box(0.04,0.42,0.04,darkMetal,x,0.21,z);
box(1.2,0.04,0.6,metal,0.2,0.75,-1.18);
for (const [x,z] of [[-0.37,-1.44],[0.77,-1.44],[-0.37,-0.92],[0.77,-0.92]]) box(0.04,0.75,0.04,darkMetal,x,0.375,z);
box(0.74,0.56,0.06,new THREE.MeshStandardMaterial({color:0x1b1c1d,roughness:0.7}),0.2,1.08,-1.33); box(0.08,0.28,0.08,darkMetal,0.2,0.9,-1.36);
const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.64,0.48), new THREE.MeshBasicMaterial({map:tex})); screen.position.set(0.2,1.08,-1.296); scene.add(screen);
const PC_HIT = [screen]; /* 모니터 클릭 영역 */
const lens = new THREE.Mesh(new THREE.SphereGeometry(0.05,16,12), new THREE.MeshBasicMaterial({color:0xff3b2f})); lens.position.set(0,2.15,0); scene.add(lens);
scene.add(new THREE.AmbientLight(0xffffff, 0.35));
const lamp = new THREE.PointLight(0xdfe8ff, 6, 6, 1.6); lamp.position.set(0,2.0,0.2); scene.add(lamp);
const glow = new THREE.PointLight(0x5cff9a, 0.8, 1.8); glow.position.set(0.2,1.1,-1.0); scene.add(glow);
const CAM_ROOM = {p:new THREE.Vector3(0.45,1.5,1.25), t:new THREE.Vector3(-0.05,0.95,-1.2)};
const CAM_BED = {p:new THREE.Vector3(-0.68,0.66,1.2), t:new THREE.Vector3(-0.35,2.2,0.15)}; // 침대에 누워 천장(AI 렌즈)을 봄
const CAM_PLAY = {p:new THREE.Vector3(0.2,1.08,-0.76), t:new THREE.Vector3(0.2,1.08,-1.3)};
const camPos = CAM_ROOM.p.clone(), camTgt = CAM_ROOM.t.clone();
const ray = new THREE.Raycaster();
function C_DUEL(){ return CONFIG.duel; }
function mouseAim(){ // 마우스 커서가 가리키는 모니터 화면 위치 → 경기장 좌표
  if (!mouseNDC) return null; ray.setFromCamera({ x: mouseNDC[0], y: mouseNDC[1] }, cam); const h = ray.intersectObject(screen)[0];
  if (!h || !h.uv) return null; return { x: h.uv.x*640 - DX, y: (1-h.uv.y)*480 - DY }; }
const outScene = new THREE.Scene(); outScene.background = new THREE.Color(0x030303);
const outCam = new THREE.PerspectiveCamera(48, 1, 0.1, 220);
outScene.add(new THREE.AmbientLight(0xffffff, 0.22));
const spot = new THREE.SpotLight(0xffffff, 60, 25, 0.55, 0.45, 1.2); spot.position.set(1.5,8,3); outScene.add(spot); spot.target.position.set(0,0.5,0); outScene.add(spot.target);
const floorM = new THREE.Mesh(new THREE.PlaneGeometry(40,40), new THREE.MeshStandardMaterial({color:0x151617, roughness:0.9})); floorM.rotation.x = -Math.PI/2; outScene.add(floorM);
const cubeMat = new THREE.MeshStandardMaterial({color:0x7a7e82, metalness:0.65, roughness:0.45});
function makeCube(){ const c = new THREE.Mesh(new THREE.BoxGeometry(2.2,2.2,2.2), cubeMat); c.add(new THREE.LineSegments(new THREE.EdgesGeometry(c.geometry), new THREE.LineBasicMaterial({color:0x2a2c2e}))); outScene.add(c); return c; }
let cube = makeCube(), stackTop = 0; // stackTop: 폐기된 박스들이 쌓인 높이 (새 박스는 그 위에 놓임)
const press = new THREE.Group(); outScene.add(press);
box(2.05,0.45,2.05,darkMetal,0,0.225,0,press); box(0.5,12,0.5,darkMetal,0,6.5,0,press);
/* Meshy 프레스: 아래판 = 바닥(고정), 위판+피스톤 = 내려와서 찍음 (2026-12-08) */
const pressBase = new THREE.Group(); outScene.add(pressBase);
function applyPressModel(){ const A = ASSET.cache.press, src = A.geo, idx = src.index.array, P = src.attributes.position, H = A.dims.y, lo = [], mid = [];
  for (let t = 0; t < idx.length; t += 3) { const cy = (P.getY(idx[t]) + P.getY(idx[t+1]) + P.getY(idx[t+2]))/3; if (cy < H*0.25) lo.push(idx[t], idx[t+1], idx[t+2]); else if (cy < H*0.5) mid.push(idx[t], idx[t+1], idx[t+2]); } /* 위쪽 실린더(50% 이상)는 버리고 코드 기둥 사용 */
  const ys = l => l.map(i => P.getY(i)), midMin = Math.min(...ys(mid)), loMin = Math.min(...ys(lo)), loMax = Math.max(...ys(lo));
  const plate = src.clone(); plate.setIndex(mid); plate.translate(0, -midMin, 0);
  const bot = src.clone(); bot.setIndex(lo); bot.translate(0, -loMin, 0);
  press.children[0].visible = false; press.add(new THREE.Mesh(plate, A.mat)); const bm = new THREE.Mesh(bot, A.mat); bm.scale.set(1.2, 1, 1.2); pressBase.add(bm);
  if (stackTop === 0) { const hb = loMax - loMin; stackTop = hb; cube.position.y += hb; press.position.y += hb; } } /* 아래판 위에 박스가 놓임 */
const shards = []; let shake = 0, burst = false;
function resize(){ renderer.setSize(innerWidth, innerHeight); const a = innerWidth/innerHeight;
  cam.aspect = a; cam.fov = a < 1 ? 85 : 60; cam.updateProjectionMatrix(); outCam.aspect = a; outCam.fov = a < 1 ? 70 : 48; outCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function resetOut(){ S.out = false; burst = false; shake = 0; cube.scale.set(1,1,1); cube.position.set(0, stackTop + 1.1, 0); press.position.y = stackTop + 9; ceiling.position.y = 2.2; }
resetOut();
function thud(){ if (!actx) return; try { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.setValueAtTime(70, actx.currentTime); o.frequency.exponentialRampToValueAtTime(35, actx.currentTime+0.3);
  g.gain.setValueAtTime(0.7, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime+0.35); o.connect(g).connect(sfxOut()); o.start(); o.stop(actx.currentTime+0.4); } catch(e){} }
// 새 샘플: 압착된 박스 위에 새 박스가 내려와 놓인 뒤 박스 안으로 전환
function startRespawn(){ stackTop += 2.2*cube.scale.y; cube = makeCube(); cube.position.set(0, stackTop + 1.1 + 7, 0); press.position.y = stackTop + 9; burst = false;
  S.mode = 'respawn'; S.timer = 0; S.out = true; S.landed = false; }
function stepRespawn(dt){ const T = CONFIG.timing, t = S.timer, y0 = stackTop + 1.1;
  if (t < T.boxDrop) cube.position.y = y0 + 7*(1 - Math.pow(t/T.boxDrop, 2));
  else { cube.position.y = y0; if (!S.landed) { S.landed = true; shake = 0.15; thud(); } }
  shake = Math.max(0, shake - dt*0.3);
  if (t >= T.boxDrop + T.boxHold) { S.out = false; S.mode = 'intro'; S.timer = 0; ceiling.position.y = 2.2; renderGames(); $games.style.display = 'flex'; intro(); } }
function crunch(vol = 1, cut = 1800){ if (!actx) return; try { /* vol·cut: 멀리서 들리는 압착은 작고 둔하게 */
  const buf = actx.createBuffer(1, actx.sampleRate*0.5, actx.sampleRate), d = buf.getChannelData(0);
  for (let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/d.length, 2.5) * (Math.random()<0.02?2:1);
  const src = actx.createBufferSource(); src.buffer = buf; const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut;
  const g = actx.createGain(); g.gain.value = 0.9*vol; src.connect(lp).connect(g).connect(sfxOut()); src.start();
  const o = actx.createOscillator(), og = actx.createGain(); o.frequency.setValueAtTime(90, actx.currentTime); o.frequency.exponentialRampToValueAtTime(30, actx.currentTime+0.4);
  og.gain.setValueAtTime(0.8*vol, actx.currentTime); og.gain.exponentialRampToValueAtTime(0.001, actx.currentTime+0.45); o.connect(og).connect(sfxOut()); o.start(); o.stop(actx.currentTime+0.5);
} catch(e){} }
function doBurst(){ burst = true; shake = 0.35; crunch();
  for (let i=0;i<70;i++) { const sz = 0.05 + Math.random()*0.22, m = new THREE.Mesh(new THREE.BoxGeometry(sz, sz*(0.2+Math.random()*0.8), sz), i%5 ? cubeMat : darkMetal);
    const a = Math.random()*Math.PI*2, r = 1.0 + Math.random()*0.3; m.position.set(Math.cos(a)*r, stackTop + 0.2+Math.random()*0.4, Math.sin(a)*r); outScene.add(m);
    shards.push({ m, sz, v: new THREE.Vector3(Math.cos(a)*(2+Math.random()*5), 1+Math.random()*4, Math.sin(a)*(2+Math.random()*5)), w: new THREE.Vector3(Math.random()*12, Math.random()*12, Math.random()*12) }); }
  while (shards.length > 350) outScene.remove(shards.shift().m); } // 파편은 남겨 둠(이전 샘플의 흔적)
function stepCrush(dt){
  const T = CONFIG.timing, t = S.timer;
  if (t < T.crushInside) { ceiling.position.y = 2.2 - 0.6*Math.pow(t/T.crushInside, 2); return; }
  S.out = true; const t2 = t - T.crushInside - T.outsideHold, top = 2.2, base = stackTop;
  if (t2 < 0) return;
  if (t2 < T.pressDrop) press.position.y = base + 9 - (9-top)*Math.pow(t2/T.pressDrop, 2.2);
  else { const k = Math.min(1, (t2 - T.pressDrop)/T.squash), h = top*(1 - 0.88*Math.pow(k, 0.6));
    press.position.y = base + h; cube.scale.set(1 + 0.18*k, h/top, 1 + 0.18*k); cube.position.y = base + h/2; if (!burst) doBurst(); }
  for (const s of shards) { s.v.y -= 9.8*dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w.x*dt; s.m.rotation.y += s.w.y*dt;
    if (s.m.position.y < s.sz/2) { s.m.position.y = s.sz/2; s.v.y *= -0.3; s.v.x *= 0.7; s.v.z *= 0.7; s.w.multiplyScalar(0.6); } }
  shake = Math.max(0, shake - dt*0.35);
  if (t2 >= T.pressDrop + T.squash + T.crushAfter) finish('E4');
}

