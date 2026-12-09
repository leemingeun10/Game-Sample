/* SAMPLE — items */
// =====================================================================
// 미스터리 박스 · 해킹 툴 · 진열품 · 탈출
// =====================================================================
const hackOf = id => CONFIG.hacks.find(h => h.id === id), hk = id => !!S.inv.installed[id]; // hk: 해킹 툴 설치 여부
function hackTag(game){ return ''; } /* 2026-12-09 대전 화면에서 해킹 특전 이름 표시 제거(글자 겹침) */
const itemGroup = new THREE.Group(); scene.add(itemGroup); // 진열품(인형·그림) — 압착되면 함께 사라짐
const boxGroup = new THREE.Group(); boxGroup.position.set(0.36, 0.772, -0.9); scene.add(boxGroup);
function qTex(){ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#5a3d8a'; g.fillRect(0,0,64,64);
  g.strokeStyle = '#ffd23a'; g.lineWidth = 4; g.strokeRect(4,4,56,56); g.fillStyle = '#ffd23a'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.fillText('?', 32, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const Q_TEX = qTex();
function placeBox(){ while (boxGroup.children.length) boxGroup.remove(boxGroup.children[0]);
  { const am = ASSET.mesh('box'); if (am) { boxGroup.add(am); S.boxItem = { body: am, lid: new THREE.Object3D(), open: 0 }; return; } } /* Meshy 박스 */
  const m = new THREE.MeshStandardMaterial({ map: Q_TEX, roughness: 0.6 }), b = new THREE.Mesh(new THREE.BoxGeometry(0.12,0.12,0.12), m); b.position.y = 0.06; boxGroup.add(b);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.13,0.02,0.13), new THREE.MeshStandardMaterial({ color: 0x3e2a63 })); lid.position.y = 0.125; boxGroup.add(lid);
  S.boxItem = { body: b, lid, open: 0 }; }
/* 같은 당첨은 다시 나오지 않음 (2026-12-07): 부품·코어·인형·그림·칼은 한 번씩, 해킹 툴은 6종이 각각 한 번씩 → 박스 내용물은 모두 11개, 다 뽑으면 품절 */
function boxPool(){ const I = S.inv, pool = {};
  for (const [k, w] of Object.entries(CONFIG.box.weights)) { if (k === 'hack' ? !I.term : !I.got[k]) pool[k] = w; } /* 해킹 단말기는 한 번만 */
  return pool; }
const boxEmpty = () => !Object.keys(boxPool()).length;
function rollBox(){ const B = CONFIG.box, I = S.inv, pool = boxPool(), need = !(I.got.core && I.got.part); let it = null;
  if (S.forceItem && pool[S.forceItem]) it = S.forceItem; S.forceItem = null; /* 테스트·촬영용 (이미 받은 것은 무시) */
  if (!it && need && I.dry >= B.pity) it = I.got.core ? 'part' : 'core'; /* 천장: 확정 */
  if (!it) { const ws = Object.entries(pool), tot = ws.reduce((a,[,w]) => a + w, 0); if (!tot) return null; let r = rng()*tot; it = ws[ws.length-1][0]; for (const [k,w] of ws) { r -= w; if (r <= 0) { it = k; break; } } }
  const progress = it === 'core' || it === 'part';
  if (it === 'hack') { I.term = true; attachTerminal(); it = { term: true }; } /* 2026-12-09 해킹 단말기: 뽑히면 바로 붙고, 특전 8개를 100CR씩 계속 해금 */
  else I.got[it] = true;
  if (it === 'core') { I.core++; placeDevice('core'); } else if (it === 'part') { I.part++; placeDevice('part'); } else if (it === 'doll') { I.dolls++; addDoll(); } else if (it === 'picture') { I.pictures++; addPicture(); } else if (it === 'knife') { I.knife++; placeKnife(); }
  I.dry = need ? (progress ? 0 : I.dry + 1) : 0; I.boxes++;
  return it; }
const ITEM_INFO = { core: ['●', '빛나는 구체', '손바닥만 한 구체가 희미하게 빛난다. 책상 위에 올려 두었다.'], part: ['⚙', '정체를 알 수 없는 장치', '묵직하다. 책상 위에 올려 두었다.'],
  doll: ['🧸', '인형', '컴퓨터 옆에 놓아 두었다.'], picture: ['🖼', '그림', '벽에 걸어 두었다.'], knife: ['🔪', '칼', '짧고 날카로운 칼. 책상 위에 올려 두었다.'] };
function openBox(){ const B = S.boxItem; if (!B || B.opening) return; B.opening = true; SFX.open(); const it = rollBox(); if (!it) { finishOpen(); return; }
  if (BOT) { finishOpen(); return; }
  setTimeout(() => { finishOpen(); showCard(it); }, 650); }
function finishOpen(){ while (boxGroup.children.length) boxGroup.remove(boxGroup.children[0]); S.boxItem = null; }
function showCard(it){ const box = document.getElementById('cardBox'); let ic, name, desc;
  if (it.term) { ic = '💾'; name = '해킹 단말기'; desc = `컴퓨터 옆에 단말기가 붙었습니다.<br>단말기를 클릭해 특전 ${CONFIG.hacks.length}개 중 원하는 것을 ${CONFIG.hackUnlock}CR씩 해금할 수 있습니다. 모두 해금해도 됩니다.`; }
  else [ic, name, desc] = ITEM_INFO[it];
  const ready = false;
  box.innerHTML = `<div class="ic">${ic}</div><h3>${name}</h3><p>${desc}${ready ? '<br><b style="color:#ffd23a">코어와 부품이 모두 모였습니다. 태블릿에서 조립할 수 있습니다.</b>' : ''}</p><button id="cardOk">확인</button>`;
  document.getElementById('card').style.display = 'flex'; S.card = true;
  document.getElementById('cardOk').onclick = () => { document.getElementById('card').style.display = 'none'; S.card = false; }; }
function animBox(dt){ const B = S.boxItem; if (!B || !B.opening) return; B.open += dt; B.lid.position.y = 0.125 + B.open*0.35; B.lid.rotation.z = B.open*3; B.body.scale.setScalar(Math.max(0.01, 1 - B.open*1.2)); }
// 인형: 컴퓨터 왼쪽 책상 위에 쌓임
function addDoll(){ const n = S.inv.dolls - 1, col = [0xe8a0a0, 0xa0c8e8, 0xe8d8a0, 0xb8e8a0, 0xd0a0e8][n % 5], g = new THREE.Group();
  const md = ASSET.mesh('doll'); if (md) { md.position.y = -0.0385; g.add(md); } else { /* Meshy 인형 (실패하면 아래 도형) */
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 }), body = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), mat); body.scale.y = 1.1; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), mat); head.position.y = 0.05; g.add(head);
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), mat); ear.position.set(sx*0.018, 0.074, 0); g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })); eye.position.set(sx*0.009, 0.054, 0.025); g.add(eye); } }
  dollPos(g, n); g.rotation.y = (rng()-0.5)*1.2; g.rotation.z = (rng()-0.5)*0.3; g.userData.doll = true; g.userData.col = col; dolls3D.push(g);
  itemGroup.add(g); }
const dolls3D = [];
/* 2026-12-09 책상 자리 지정: 박스에서 나온 순서대로 칸을 하나씩 차지 (겹침 방지). 칸 번호는 S.inv.slots 에 저장 */
const DESK_SLOTS = [[-0.3, -1.22], [-0.3, -0.92], [-0.06, -0.9], [0.14, -0.88]];
function deskSlot(kind){ const I = S.inv; I.slots = I.slots || {};
  if (I.slots[kind] === undefined) { const used = new Set(Object.values(I.slots)); let i = 0; while (used.has(i)) i++; I.slots[kind] = Math.min(i, DESK_SLOTS.length - 1); }
  return DESK_SLOTS[I.slots[kind]]; }
function dollPos(g){ const [x, z] = deskSlot('doll'); g.position.set(x, 0.81, z); } /* 인형은 1개만 (같은 당첨 금지, 2026-12-07) */
// 그림: 벽에 차례로 걸림 (그림마다 다른 추상화)
const PIC_SPOTS = [[-0.75,1.55,-1.485,0]]; /* 그림은 1장만 (같은 당첨 금지, 2026-12-07) */
function addPicture(){ const n = S.inv.pictures - 1; if (n >= PIC_SPOTS.length) return; const [x,y,z,ry] = PIC_SPOTS[n];
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d'), hue = Math.floor(rng()*360);
  g.fillStyle = `hsl(${hue},30%,${20+rng()*30}%)`; g.fillRect(0,0,128,96);
  for (let i=0;i<7;i++) { g.fillStyle = `hsla(${(hue + rng()*120) % 360},${40+rng()*40}%,${40+rng()*40}%,0.85)`; if (rng() < 0.5) { g.beginPath(); g.arc(rng()*128, rng()*96, 6+rng()*26, 0, 7); g.fill(); } else g.fillRect(rng()*110, rng()*80, 10+rng()*50, 6+rng()*40); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const fr = new THREE.Group(); box(0.44,0.34,0.02,new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.7 }),0,0,0,fr);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.38,0.28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); art.position.z = 0.012; fr.add(art);
  fr.position.set(x,y,z); fr.rotation.y = ry; itemGroup.add(fr); }
function clearItems3D(){ while (itemGroup.children.length) itemGroup.remove(itemGroup.children[0]); termDev = null; dolls3D.length = 0; finishOpen(); clearKnife(); }
function buyBox(){ const B = CONFIG.box; if (S.credit < B.price || S.boxItem || boxEmpty()) return false; S.credit -= B.price; placeBox(); if (S.tablet) renderTablet('미스터리 박스가 책상 위로 배달되었습니다. 클릭해서 여세요.'); return true; }

// 탈출: 코어+부품 조립 → 박스가 열리고 밖으로 → 카메라가 멀어지며 끝없는 박스 창고
let warehouse = null;
function buildWarehouse(){ // 탈출 장면: 간격을 두고 놓인 박스들 + 박스마다 위로 연결된 전선 (밝게)
  const spots = []; for (let ix=-9; ix<=9; ix++) for (let iz=-9; iz<=9; iz++) { if (!ix && !iz) continue; spots.push([ix*7 + (rng()-0.5)*0.6, iz*7 + (rng()-0.5)*0.6]); }
  const M = new THREE.Matrix4(), boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2,2.2,2.2), new THREE.MeshStandardMaterial({ color: 0x8c9196, metalness: 0.5, roughness: 0.45 }), spots.length);
  const cables = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07,0.07,1,6), new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.8 }), spots.length);
  const leds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3b2f }), spots.length);
  spots.forEach(([x,z], i) => { M.makeTranslation(x, 1.1, z); boxes.setMatrixAt(i, M); M.makeScale(1, 18, 1).setPosition(x, 2.2 + 9, z); cables.setMatrixAt(i, M); M.makeTranslation(x + 0.6, 2.25, z + 0.6); leds.setMatrixAt(i, M); });
  warehouse = new THREE.Group(); warehouse.add(boxes, cables, leds); warehouse.userData = { boxes, leds, spots };
  const trunkM = new THREE.MeshStandardMaterial({ color: 0x18191b }); for (let iz=-9; iz<=9; iz++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.18,140,8), trunkM); t.rotation.z = Math.PI/2; t.position.set(0, 20.2, iz*7); warehouse.add(t); } // 천장 쪽 굵은 전선
  const myCable = new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,18,6), trunkM); myCable.position.set(0, 11.2, 0); warehouse.add(myCable); // 내 박스의 전선
  const hemi = new THREE.HemisphereLight(0xdfe6ee, 0x3a3c40, 1.5), sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(20, 40, 25); warehouse.add(hemi, sun);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(400,400), new THREE.MeshStandardMaterial({ color: 0x34373b, roughness: 0.95 })); fl.rotation.x = -Math.PI/2; fl.position.y = -0.01; warehouse.add(fl);
  warehouse.visible = false; outScene.add(warehouse); }
// ---- 해킹 단말: 컴퓨터 옆에 붙는 작은 화면 ----
const HACK_SLOTS = [[0.61,1.26],[0.61,1.13],[0.61,1.0],[-0.21,1.26],[-0.21,1.13],[-0.21,1.0],[0.61,0.87],[-0.21,0.87]];
/* 해킹 단말기 하나 (2026-12-09): 화면에 해금한 특전 수 표시. 클릭 → 특전 8개 목록에서 100CR씩 해금 */
let termDev = null;
function drawTerm(){ if (!termDev) return; const g = termDev.g, n = CONFIG.hacks.filter(h => S.inv.installed[h.id]).length, all = CONFIG.hacks.length;
  g.fillStyle = n ? '#031208' : '#140806'; g.fillRect(0,0,128,80); g.fillStyle = n ? '#7fdc8a' : '#e0a050'; g.font = 'bold 15px monospace'; g.fillText('HACK TERM', 8, 24);
  g.font = '12px monospace'; g.fillText(`PERK ${n}/${all}`, 8, 46); for (let k = 0; k < all; k++) { g.fillStyle = S.inv.installed[CONFIG.hacks[k].id] ? '#7fdc8a' : '#3a2a20'; g.fillRect(8 + k*14, 58, 10, 10); } termDev.t.needsUpdate = true; }
function attachTerminal(){ if (termDev) return; const [x, y] = HACK_SLOTS[0], c = document.createElement('canvas'); c.width = 128; c.height = 80; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const dev = new THREE.Group(); termDev = { g, t, dev };
  const am = ASSET.mesh('terminal'); if (am) dev.add(am); else box(0.11,0.075,0.02,new THREE.MeshStandardMaterial({ color: 0x1a1c1e, metalness: 0.5 }),0,0,0,dev);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.095,0.06), new THREE.MeshBasicMaterial({ map: t })); scr.position.z = am ? ASSET.dims('terminal').z/2 + 0.002 : 0.011; if (am) scr.scale.setScalar(0.8); dev.add(scr);
  dev.position.set(x, y, -1.31); dev.rotation.y = -0.25; dev.userData.hack = 'term'; itemGroup.add(dev); drawTerm(); }
function unlockHack(id){ if (S.inv.installed[id] || S.credit < CONFIG.hackUnlock) return false; S.credit -= CONFIG.hackUnlock; S.inv.installed[id] = true; SFX.unlock(); drawTerm(); hud(); return true; }
const GNAME = { dodge: '닷지', duel: '데스매치', race: '레이스', rpg: 'RPG' };
function askUnlock(){ const box = document.getElementById('cardBox'); S.card = true; document.getElementById('card').style.display = 'flex';
  const n = CONFIG.hacks.filter(h => S.inv.installed[h.id]).length;
  box.innerHTML = `<div class="ic">💾</div><h3>해킹 단말기 · 특전 ${n}/${CONFIG.hacks.length}</h3><p style="margin:4px 0 8px">특전 하나에 ${CONFIG.hackUnlock}CR · 보유 <b style="color:#ffd36a">${S.credit}CR</b></p>
    <div class="hpick">${CONFIG.hacks.map(h => { const on = S.inv.installed[h.id], can = S.credit >= CONFIG.hackUnlock;
      return `<button data-h="${h.id}" ${on || !can ? 'disabled' : ''} style="${on ? 'border-color:#4fae62;color:#7fdc8a' : ''}"><b>[${GNAME[h.game]}] ${h.name}</b><br><small>${h.desc}</small><br><small>${on ? '작동 중' : can ? `${CONFIG.hackUnlock}CR 해금` : '크레딧 부족'}</small></button>`; }).join('')}</div><button id="hkNo">닫기</button>`;
  box.querySelectorAll('.hpick button').forEach(b => b.onclick = () => { if (unlockHack(b.dataset.h)) askUnlock(); });
  document.getElementById('hkNo').onclick = () => { document.getElementById('card').style.display = 'none'; S.card = false; }; }
// ---- 책상 위 정체불명의 장치(부품)·빛나는 구체(코어) — 클릭하면 살펴보기 ----
const devGroup = new THREE.Group(); scene.add(devGroup); const DEV = {};
const DEV_POS = { part: new THREE.Vector3(-0.34, 0.772, -1.3), core: new THREE.Vector3(-0.37, 0.772, -1.13) }; /* 모니터 왼쪽 (태블릿에 가리지 않게) */
function placeDevice(kind){ if (DEV[kind]) return; const g = new THREE.Group(), am = ASSET.mesh(kind); /* Meshy 장치·구체 */
  if (am) { g.add(am); if (kind === 'core') { const pl = new THREE.PointLight(0x7fd4ff, 0.6, 0.6); pl.position.y = 0.05; g.add(pl); } }
  else if (kind === 'part') { const m = new THREE.MeshStandardMaterial({ color: 0x5a5f66, metalness: 0.7, roughness: 0.4 }), dk = new THREE.MeshStandardMaterial({ color: 0x222428, metalness: 0.6 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.12, 16), m); body.rotation.z = Math.PI/2; body.position.y = 0.05; g.add(body);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16), dk); sock.position.set(0, 0.096, 0); g.add(sock);
    for (let k=0;k<5;k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.11, 0.11), dk); fin.position.set(-0.05 + k*0.025, 0.05, 0); g.add(fin); }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 12), m); tip.rotation.z = -Math.PI/2; tip.position.set(0.09, 0.05, 0); g.add(tip); }
  else { const glow = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshBasicMaterial({ color: 0x7fd4ff })); glow.position.y = 0.04; g.add(glow);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.016, 12), new THREE.MeshStandardMaterial({ color: 0x2a2c2e })); stand.position.y = 0.008; g.add(stand);
    const pl = new THREE.PointLight(0x7fd4ff, 0.6, 0.6); pl.position.y = 0.05; g.add(pl); }
  { const [x, z] = deskSlot(kind); DEV_POS[kind].set(x, 0.772, z); } g.position.copy(DEV_POS[kind]); g.userData.kind = kind; devGroup.add(g); DEV[kind] = g; }
const $insp = () => document.getElementById('insp');
function inspect(kind){ S.mode = 'inspect'; S.inspect = kind; $games.style.display = 'none';
  const I = ITEM_INFO[kind], canAdd = kind === 'part' && DEV.core;
  $insp().innerHTML = `<h3>${I[1]}</h3><p>${kind === 'part' ? '묵직하다. 가운데에 무언가를 끼울 수 있는 홈이 있다.' : '손바닥만 한 구체가 희미하게 빛난다.'}</p>${canAdd ? '<button class="plus" id="inspAdd">＋</button>' : ''}<button id="inspClose">닫기</button>`;
  $insp().style.display = 'block'; document.getElementById('inspClose').onclick = endInspect;
  if (canAdd) document.getElementById('inspAdd').onclick = assemble; }
function endInspect(){ $insp().style.display = 'none'; if (S.mode === 'inspect') { S.mode = 'between'; S.timer = 0; renderGames(); $games.style.display = 'flex'; } }
function assemble(){ $insp().style.display = 'none'; S.assembleT = 0; S.mode = 'assemble'; }
function stepAssemble(dt){ S.assembleT += dt; const k = Math.min(1, S.assembleT/0.8), c = DEV.core, p = DEV.part, to = p.position.clone().add(new THREE.Vector3(0, 0.1, 0));
  c.position.lerpVectors(DEV_POS.core, to, k); c.position.y += Math.sin(k*Math.PI)*0.08;
  if (k >= 1 && S.assembleT > 1.1) { devGroup.remove(c); devGroup.remove(p); DEV.core = DEV.part = null; S.inv.core--; S.inv.part--; giveDrill(); S.mode = 'between'; S.timer = 0; renderGames(); $games.style.display = 'flex'; } }
// ---- 칼: 뽑으면 책상 위 → 클릭해서 손에 듦 → 벽을 긁어 자국(최대 10개) / 인형을 가름 ----
let knifeDesk = null, knifeHand = null; const KH = new THREE.Vector3(0.08, -0.06, -0.27); /* 화면 안쪽으로 올림 */
function knifeMesh(){ { const am = ASSET.mesh('knife'); if (am) { const g = new THREE.Group(); g.add(am); return g; } } /* Meshy 칼 */
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xd0d4d8, metalness: 0.9, roughness: 0.2 }), dk = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.8 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.003, 0.1), steel); blade.position.z = -0.05; g.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.022, 4), steel); tip.rotation.x = -Math.PI/2; tip.scale.set(1, 1, 0.2); tip.position.z = -0.111; g.add(tip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.006), new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 0.7 })); g.add(guard);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, 0.06), dk); handle.position.z = 0.033; g.add(handle); return g; }
function placeKnife(){ if (knifeDesk) return; knifeDesk = knifeMesh(); { const hit = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); knifeDesk.add(hit); } /* 잡기 쉬운 넓은 클릭 영역 */ { const [x, z] = deskSlot('knife'); knifeDesk.position.set(x, 0.778, z); } knifeDesk.rotation.y = 0.35; scene.add(knifeDesk); }
function holdKnife(on){ S.holdKnife = on; if (knifeDesk) knifeDesk.visible = !on;
  if (on && !knifeHand) { knifeHand = knifeMesh(); knifeHand.scale.setScalar(0.85); { const hm = ASSET.mesh('hand'); if (hm) { hm.position.set(0.1, -0.066, 0.05); knifeHand.add(hm); } } /* 칼을 쥔 손 */ knifeHand.position.copy(KH); knifeHand.rotation.set(0.35, 0.25, 0); cam.add(knifeHand); } updHeld(); }
function updHeld(){ document.getElementById('held').style.display = S.holdKnife && (S.mode === 'between' || S.mode === 'intro') && !BOT ? 'block' : 'none'; }
document.getElementById('heldBtn').onclick = () => holdKnife(false);
function scrape(){ if (!actx) return; try { const n = actx.sampleRate*0.22, buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0); for (let i=0;i<n;i++) d[i] = (Math.random()*2-1)*Math.sin(Math.PI*i/n)*0.6;
  const src = actx.createBufferSource(); src.buffer = buf; const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 2; src.connect(bp).connect(sfxOut()); src.start(); } catch(e){} }
function scratch(p, n){ S.swipe = CONFIG.knife.swipe; if (S.scratches.length >= CONFIG.knife.maxScratch) return; scrape(); /* 10개가 넘으면 휘두르기만 하고 자국은 더 생기지 않음 */
  const g = new THREE.Group(), len = 0.12 + rng()*0.1;
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.006), new THREE.MeshBasicMaterial({ color: 0x18191b })); g.add(cut);
  const hi = new THREE.Mesh(new THREE.PlaneGeometry(len*0.94, 0.0022), new THREE.MeshBasicMaterial({ color: 0xd6d9dc })); hi.position.set(0, -0.0045, 0.0003); g.add(hi);
  g.position.copy(p).addScaledVector(n, 0.003); g.lookAt(p.clone().add(n)); g.rotateZ((rng()-0.5)*1.2 + 0.35); g.userData.len = len; g.scale.x = 0.01; g.userData.grow = 0; scene.add(g); S.scratches.push(g); }
function animKnife(dt){ for (const g of S.scratches) if (g.userData.grow < 1) { g.userData.grow = Math.min(1, g.userData.grow + dt/CONFIG.knife.swipe); g.scale.x = Math.max(0.01, g.userData.grow); }
  if (!knifeHand) return; knifeHand.visible = !!S.holdKnife && ['between','intro','cut'].includes(S.mode) && !S.out;
  if (S.mode === 'cut') return;
  if (S.swipe > 0) { S.swipe = Math.max(0, S.swipe - dt); const p = 1 - S.swipe/CONFIG.knife.swipe; knifeHand.position.set(KH.x + lerp(0.05, -0.14, p), KH.y + 0.04*Math.sin(p*Math.PI), KH.z - 0.08*Math.sin(p*Math.PI)); knifeHand.rotation.set(0.35, 0.25, lerp(0.5, -0.6, p)); }
  else { knifeHand.position.copy(KH); knifeHand.rotation.set(0.35, 0.25, 0); } }
// 인형 가르기 → 접힌 종이(PROJECT G 계획서) → 읽으면 버려짐
const halfGeo = {}; /* Meshy 인형을 좌우로 가른 반쪽 (삼각형 중심의 x 부호로 나눔) */
function dollHalfMeshy(side){ const A = ASSET.cache.doll; if (!A) return null;
  if (!halfGeo[side]) { const src = A.geo, idx = src.index.array, pos = src.attributes.position, keep = [];
    for (let t = 0; t < idx.length; t += 3) { const cx = pos.getX(idx[t]) + pos.getX(idx[t+1]) + pos.getX(idx[t+2]); if (cx*side >= 0) keep.push(idx[t], idx[t+1], idx[t+2]); }
    const g = src.clone(); g.setIndex(keep); halfGeo[side] = g; }
  const g = new THREE.Group(), m = new THREE.Mesh(halfGeo[side], A.mat.clone()); m.material.side = THREE.DoubleSide; g.add(m);
  const inner = new THREE.Mesh(halfGeo[side], new THREE.MeshStandardMaterial({ color: 0x241c1a, roughness: 1, side: THREE.BackSide })); g.add(inner); m.material.side = THREE.FrontSide; /* 속이 빈 모습 (솜 제거, 2026-12-08) */
  return g; }
function dollHalf(col, side){ const mh = dollHalfMeshy(side); if (mh) return mh; const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, side: THREE.DoubleSide }), fill = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 1, side: THREE.DoubleSide });
  const ps = side < 0 ? -Math.PI/2 : Math.PI/2;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10, ps, Math.PI), mat); body.scale.y = 1.1; body.position.y = 0.035; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 10, ps, Math.PI), mat); head.position.y = 0.085; g.add(head);
  const f1 = new THREE.Mesh(new THREE.CircleGeometry(0.033, 16), fill); f1.rotation.y = Math.PI/2; f1.scale.set(1, 1.1, 1); f1.position.y = 0.035; g.add(f1);
  const f2 = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), fill); f2.rotation.y = Math.PI/2; f2.position.y = 0.085; g.add(f2);
  const ear = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), mat); ear.position.set(side*0.018, 0.109, 0); g.add(ear);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })); eye.position.set(side*0.009, 0.089, 0.025); g.add(eye); return g; }
function paperMesh(){ const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#efe9d8'; x.fillRect(0,0,128,96);
  x.fillStyle = '#b0302a'; x.fillRect(0,0,128,10); x.fillStyle = '#333'; x.font = 'bold 15px monospace'; x.fillText('PROJECT G', 18, 40); x.fillStyle = '#888'; for (let y=54; y<90; y+=9) x.fillRect(18, y, 70 + (y*7)%30, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.045), [0,0,0,0,0,0].map((_, i) => i === 2 ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }) : new THREE.MeshStandardMaterial({ color: 0xe6dfcc, roughness: 0.9 })));
  g.add(m); return g; }
function startCut(doll){ S.mode = 'cut'; S.timer = 0; S.cutDoll = doll; S.cutAt = doll.position.clone(); S.cutSplit = null; $games.style.display = 'none'; updHeld(); }
function stepCut(dt){ const A = CONFIG.cutAnim, t = S.timer, t1 = A.zoom, t2 = t1 + A.slash, t3 = t2 + A.split, t4 = t3 + A.paper, t5 = t4 + A.discard, d = S.cutDoll, at = S.cutAt;
  if (t < t1) { knifeHand.position.set(KH.x + 0.03, KH.y + 0.03*t/t1, KH.z); knifeHand.rotation.set(0.35, 0.25, 0.5*t/t1); }
  else if (t < t2) { const p = (t - t1)/A.slash; knifeHand.position.set(KH.x + lerp(0.03, -0.17, p), KH.y + 0.03 - 0.05*p, KH.z - 0.06*Math.sin(p*Math.PI)); knifeHand.rotation.set(0.35, 0.25, lerp(0.5, -0.7, p));
    if (p > 0.5 && !S.cutSplit) { const sp = new THREE.Group(); sp.position.set(at.x, at.y - 0.035, at.z); sp.rotation.y = d.rotation.y; const L = dollHalf(d.userData.col, -1), Rr = dollHalf(d.userData.col, 1); sp.add(L, Rr);
      const paper = paperMesh(); paper.scale.setScalar(0.55); paper.position.y = 0.04; sp.add(paper); itemGroup.remove(d); scene.add(sp); S.cutSplit = { sp, L, R: Rr, paper }; scrape(); } }
  else if (t < t3) { const p = (t - t2)/A.split, e = 1 - Math.pow(1 - p, 3), C = S.cutSplit; knifeHand.position.lerp(KH, 0.15); knifeHand.rotation.z *= 0.85;
    C.L.rotation.z = 0.9*e; C.R.rotation.z = -0.9*e; C.L.position.x = -0.012*e; C.R.position.x = 0.012*e; C.paper.position.y = 0.012 + 0.012*e; C.paper.rotation.y = p*0.6; C.paper.scale.setScalar(lerp(0.55, 1, e)); } /* 반쪽 사이에서 살짝 드러남 (공중에 뜨지 않게) */
  else if (t < t4) { const p = (t - t3)/A.paper, e = p*p*(3 - 2*p), C = S.cutSplit; /* 종이가 책상 앞쪽으로 떨어짐 */
    if (!C.wp) { C.wp = new THREE.Vector3(); C.paper.getWorldPosition(C.wp); C.sp.remove(C.paper); scene.add(C.paper); }
    const to = new THREE.Vector3(at.x, 0.776, at.z); /* 인형이 있던 칸에 종이가 놓임 */ C.paper.position.lerpVectors(C.wp, to, e); C.paper.position.y += Math.sin(p*Math.PI)*0.012; C.paper.rotation.set(0, 0.6 - p*0.4, 0); } /* 책상 앞쪽으로 미끄러져 나옴 */
  else if (t < t5) { const p = (t - t4)/A.discard, C = S.cutSplit; C.sp.scale.setScalar(Math.max(0.001, 1 - p)); C.sp.position.y = at.y - 0.035 - 0.05*p; } /* 갈라진 인형은 버려짐 */
  else { const C = S.cutSplit; scene.remove(C.sp); S.plan = C.paper; dolls3D.splice(dolls3D.indexOf(d), 1);
    S.inv.dolls--; S.inv.cut = true; S.mode = 'between'; S.timer = 0; renderGames(); $games.style.display = 'flex'; updHeld(); say('인형 안에서 접힌 종이가 나왔다. 종이를 클릭해 읽는다.'); } }
const PLAN_HTML = `<h3>PROJECT G — 계획서</h3><div class="st">내부 문서 · 열람 후 폐기</div>
<b>목표</b><br>최고 단계의 모든 AI를 이기는 인간 1개체(G)를 만든다.<br>
<b>방법</b><ol><li>인간 샘플을 만들어 박스 하나에 1개체씩 넣는다.</li><li>샘플은 AI와 대전한다. AI는 샘플의 동작을 학습해 강해진다.</li><li>학습 가치가 바닥난 샘플은 압착 폐기하고 새 샘플을 만든다.</li><li>10일을 버틴 샘플의 뇌는 보관해 다음 학습에 쓴다.</li></ol>
<b>완료 조건</b><br>모든 게임의 최고 단계 AI를 이긴 샘플 1개체.<div style="text-align:right;margin-top:12px"><button id="planOk">확인</button></div>`;
function readPlan(){ const el = document.getElementById('plan'); el.innerHTML = `<div class="p">${PLAN_HTML}</div>`; el.style.display = 'flex'; S.card = true;
  document.getElementById('planOk').onclick = () => { el.style.display = 'none'; S.card = false; if (S.plan) { scene.remove(S.plan); S.plan = null; } S.inv.planRead = true; say('읽은 종이는 버렸다.'); }; } /* 한 번 읽으면 버려짐 */
function clearKnife(){ if (knifeDesk) { scene.remove(knifeDesk); knifeDesk = null; } if (knifeHand) { cam.remove(knifeHand); knifeHand = null; } S.holdKnife = false;
  for (const g of S.scratches || []) scene.remove(g); S.scratches = []; if (S.plan) { scene.remove(S.plan); S.plan = null; } updHeld(); }
// ---- 박스 안 벽 각인: PROJECT G 로고 + 샘플 일련번호 (서버 연결 후: 지금까지 생성된 샘플 수) ----
let engrave = null;
function makeEngrave(){ if (engrave) scene.remove(engrave); const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  const draw = (col, o) => { x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 7; x.beginPath(); x.arc(72 + o, 80 + o, 50, 0.35, Math.PI*2 - 0.2); x.stroke(); x.fillRect(80 + o, 74 + o, 44, 9);
    x.font = 'bold 58px monospace'; x.fillText('PROJECT G', 145 + o, 76 + o); x.font = 'bold 30px monospace'; x.fillText(`SAMPLE #${sno()}`, 148 + o, 124 + o); };
  draw('rgba(255,255,255,0.35)', 3); draw('rgba(8,9,10,0.85)', 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; engrave = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.225), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, metalness: 0.3 }));
  engrave.position.set(1.088, 1.86, -0.62); engrave.rotation.y = -Math.PI/2; scene.add(engrave); } /* 오른쪽 벽 */
// ---- E5 진행 램프: 모니터 뒤 위쪽 벽에 박힌 램프 (게임 수만큼, 3개가 켜지면 E5) (기본 어두운 빨강 → 그 게임 LV10 승리 시 초록) ----
const LAMPS = [0, 1, 2]; /* 2026-12-09 램프 3개: 아무 게임 LV10 승리마다 하나씩 켜짐 */
const lampMats = LAMPS.map(() => new THREE.MeshBasicMaterial({ color: 0x4a0d0b }));
LAMPS.forEach((k, i) => { const x = 0.2 + (i - 1)*0.12; box(0.07, 0.07, 0.012, darkMetal, x, 1.62, -1.493); const ring = new THREE.Mesh(new THREE.RingGeometry(0.024, 0.03, 20), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.8 })); ring.position.set(x, 1.62, -1.4855); scene.add(ring);
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.024, 20), lampMats[i]); bulb.position.set(x, 1.62, -1.486); scene.add(bulb); });
const lampOn = LAMPS.map(() => false);
/* 램프 위 전적 숫자판: 왼쪽 승, 오른쪽 패 (글자 없이 숫자만) */
const sbC = document.createElement('canvas'); sbC.width = 256; sbC.height = 64; const sbT = new THREE.CanvasTexture(sbC); sbT.colorSpace = THREE.SRGBColorSpace;
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.085), new THREE.MeshBasicMaterial({ map: sbT })); m.position.set(0.2, 1.72, -1.486); scene.add(m); box(0.36, 0.1, 0.01, darkMetal, 0.2, 1.72, -1.494); }
let sbLast = '';
function updScoreBoard(){ const k = S.wins + ':' + S.losses; if (k === sbLast) return; sbLast = k; const x = sbC.getContext('2d'); x.fillStyle = '#050807'; x.fillRect(0, 0, 256, 64);
  x.font = 'bold 44px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7dffa6'; x.fillText(String(S.wins), 72, 34); x.fillStyle = '#ff6a5a'; x.fillText(String(S.losses), 184, 34); sbT.needsUpdate = true; }
function updLamps(){ const n = GAMES.filter(k => S.lib[k].cleared).length; LAMPS.forEach((k, i) => { const on = i < n; if (on && !lampOn[i]) SFX.lamp(); lampOn[i] = on; lampMats[i].color.setHex(on ? 0x3dff6e : 0x4a0d0b); });
  if (humG) humG.gain.value = (!S.out && !['e1','end','escape'].includes(S.mode)) ? 0.02 : 0; }
// ---- 이 기기에 남는 지난 회차 뇌 기록 ----
const brainRecords = () => store.get('brains', []);
function saveBrain(code){ const r = brainRecords().filter(x => x.n !== S.sample); r.push({ n: S.sample, code }); store.set('brains', r.slice(-CONFIG.records.keep)); }
// ---- 손에 든 굴착기: 벽을 클릭하면 뚫음 ----
let drill = null; scene.add(cam);
function giveDrill(){ S.drill = true; drill = new THREE.Group(); const am = ASSET.mesh('drill'); /* Meshy 굴착기 */
  if (am) { drill.add(am); drill.userData.bit = new THREE.Object3D(); drill.position.set(0.16, -0.14, -0.32); drill.rotation.y = 0.15; cam.add(drill); return; }
  const m = new THREE.MeshStandardMaterial({ color: 0x5a5f66, metalness: 0.7, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 16), m); body.rotation.x = Math.PI/2; drill.add(body);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), new THREE.MeshBasicMaterial({ color: 0x7fd4ff })); core.position.set(0, 0.04, 0.0); drill.add(core);
  const bit = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.9, roughness: 0.25 })); bit.rotation.x = -Math.PI/2; bit.position.z = -0.13; drill.add(bit); drill.userData.bit = bit;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.04), new THREE.MeshStandardMaterial({ color: 0x222428 })); grip.position.set(0, -0.06, 0.04); drill.add(grip);
  drill.position.set(0.16, -0.14, -0.32); drill.rotation.y = 0.15; cam.add(drill); }
function startDrill(point, normal){ S.mode = 'drilling'; S.timer = 0; $games.style.display = 'none'; S.holeOpen = false; alarm();
  const crack = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x0a0a0a })); crack.position.copy(point).addScaledVector(normal, 0.013); crack.lookAt(point.clone().add(normal)); crack.scale.setScalar(0.01); scene.add(crack); S.hole = crack; }
function stepDrilling(dt){ const t = S.timer; if (drill) { drill.userData.bit.rotation.y += dt*40; drill.position.z = -0.32 - Math.min(0.08, t*0.1); }
  if (t < 2.0) { S.hole.scale.setScalar(0.02 + t*0.22); if (Math.random() < 0.4) drillNoise(); }
  else if (!S.holeOpen) { S.holeOpen = true; S.hole.material.color.setHex(0xf4f4f0); }
  const left = CONFIG.cheatCountdown - t, el = document.getElementById('cheat');
  el.style.display = 'block'; el.innerHTML = `[부정행위가 감지되었습니다]<b>${Math.max(0, Math.ceil(left))}</b>`;
  if (Math.floor(t*2) !== Math.floor((t-dt)*2)) alarm();
  if (left <= 0) { el.style.display = 'none'; S.mode = 'crush'; S.timer = 0; say(`${AIs} 부정행위 샘플. 즉시 폐기합니다.`); } } // 시간 초과 → 압착
function alarm(){ if (!actx) return; try { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = 880; g.gain.value = 0.06; o.connect(g).connect(sfxOut()); o.start(); o.stop(actx.currentTime + 0.12); } catch(e){} }
function drillNoise(){ if (!actx) return; try { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sawtooth'; o.frequency.value = 90 + Math.random()*60; g.gain.value = 0.05; o.connect(g).connect(sfxOut()); o.start(); o.stop(actx.currentTime + 0.05); } catch(e){} }
function clearDevices(){ for (const k of ['part','core']) if (DEV[k]) { devGroup.remove(DEV[k]); DEV[k] = null; } if (drill) { cam.remove(drill); drill = null; } S.drill = false; if (S.hole) { scene.remove(S.hole); S.hole = null; } }
function startEscape(){ closeTablet(); $games.style.display = 'none'; if (!warehouse) buildWarehouse();

  S.mode = 'escape'; S.timer = 0; say(`${AIs} 경고. 샘플 #${sno()}의 박스 개방이 감지되었습니다.`); }
function stepEscape(dt){ const A = CONFIG.escapeAnim, t = S.timer;
  if (t >= A.flash && !S.out) { S.out = true; warehouse.visible = true; outScene.fog = new THREE.Fog(0x3a3e44, 25, 160); outScene.background = new THREE.Color(0x3a3e44);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: 0xfff6dd })); hole.position.set(0.2, -0.1, 1.105); cube.add(hole); S.myHole = hole; } // 내 박스에 뚫린 구멍(안쪽 빛)
  if (t >= A.flash + A.rise) { S.out = false; finish('E2'); } }
function escapeCam(){ const A = CONFIG.escapeAnim, k = clamp((S.timer - A.flash)/A.rise, 0, 1), e = k*k*(3-2*k);
  outCam.position.set(lerp(0.6, 38, e), stackTop + lerp(1.2, 46, e), lerp(3.0, 58, e)); outCam.lookAt(0, stackTop*lerp(1, 0.3, e) + lerp(1.0, 0, e), 0); }

