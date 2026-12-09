/* SAMPLE — life */
// =====================================================================
// 생활 욕구 · 태블릿
// =====================================================================
const tabletMesh = (() => { const g = new THREE.Group(); // 책상 위 태블릿
  box(0.26,0.018,0.18,new THREE.MeshStandardMaterial({color:0x1d2024, metalness:0.4, roughness:0.5}),0,0,0,g);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.23,0.15), new THREE.MeshBasicMaterial({color:0x2a6f8f})); scr.rotation.x = -Math.PI/2; scr.position.y = 0.011; g.add(scr);
  g.position.set(0.62, 0.78, -1.02); g.rotation.y = -0.35; g.rotation.x = 0.12; scene.add(g); g.userData.scr = scr; return g; })();
function applyTabletModel(){ const m = ASSET.mesh('tablet'), d = ASSET.dims('tablet'), scr = tabletMesh.userData.scr; tabletMesh.children[0].visible = false; /* Meshy 태블릿 + 기존 화면 */
  m.position.y = -0.009; tabletMesh.add(m); scr.position.y = -0.009 + d.y + 0.001; scr.scale.set(d.x*0.68/0.23, d.z*0.62/0.15, 1); } /* 빛나는 화면은 코드 판을 모델 윗면에 */
function clickTablet(e){ const ndc = { x: e.clientX/innerWidth*2-1, y: -(e.clientY/innerHeight)*2+1 }; ray.setFromCamera(ndc, cam); return ray.intersectObject(tabletMesh, true).length > 0; }
function passTime(sleeping){ const N = CONFIG.needs; S.slot++;
  S.food = clamp(S.food + (sleeping ? N.food.sleepSlot : N.food.perSlot), 0, 100);
  S.sleep = clamp(sleeping ? S.sleep + N.sleep.restore : S.sleep + N.sleep.perSlot, 0, 100); }
function needLines(){ const N = CONFIG.needs, out = [];
  if (S.food < N.food.debuffBelow) out.push(`${AIs} 영양 상태 저하. 샘플의 반응 지연이 관측됩니다.`);
  if (S.sleep < N.sleep.debuffBelow) out.push(`${AIs} 수면 부족. 시각 정보 처리 저하가 관측됩니다.`);
  return out; }
const blurCvs = document.createElement('canvas'), blurCx = blurCvs.getContext('2d');
function sleepBlur(){ // 수면이 낮을수록 화면이 뭉개지고, 매우 낮으면 가끔 눈이 감김
  const N = CONFIG.needs.sleep; if (S.sleep >= N.debuffBelow) return;
  const k = (N.debuffBelow - S.sleep)/N.debuffBelow, f = 1 + k*(N.maxPixel - 1), w = Math.max(40, Math.round(640/f)), h = Math.max(30, Math.round(480/f));
  blurCvs.width = w; blurCvs.height = h; blurCx.imageSmoothingEnabled = true; blurCx.drawImage(cvs, 0, 0, w, h);
  cx.imageSmoothingEnabled = false; cx.drawImage(blurCvs, 0, 0, 640, 480); cx.imageSmoothingEnabled = true;
  cx.fillStyle = `rgba(0,0,0,${0.25*k})`; cx.fillRect(0,0,640,480);
  if (S.sleep < N.blinkBelow) { const ph = (S.clock % 3.2); if (ph < 0.35) { cx.fillStyle = `rgba(0,0,0,${Math.sin(ph/0.35*Math.PI)*0.95})`; cx.fillRect(0,0,640,480); } } }
const $tab = () => document.getElementById('tablet'), $pad = () => document.getElementById('tabletPad');
function openTablet(){ if (S.tablet) return; S.tablet = true; renderTablet(); $tab().style.display = 'flex'; }
function closeTablet(){ S.tablet = false; $tab().style.display = 'none'; }
function renderTablet(msg){ const N = CONFIG.needs, bar = (v, below) => `<div class="bar"><i style="width:${clamp(v,0,100)}%;background:${v < below/2 ? '#ff3b2f' : v < below ? '#ffb000' : '#7fdc8a'}"></i></div>`;
  $pad().innerHTML = `<h2>SAMPLE #${sno()} 생활 단말</h2>
    <div class="g"><span>식량</span>${bar(S.food, N.food.debuffBelow)}</div><div class="g"><span>수면</span>${bar(S.sleep, N.sleep.debuffBelow)}</div>
    <div class="g"><span>크레딧</span><b>${S.credit}</b></div>
    ${N.menu.map((m,i) => `<div class="row"><div>${m.name} <small>식량 +${m.food}</small></div><button data-buy="${i}" ${S.credit < m.cost || S.foodItem ? 'disabled' : ''}>${m.cost} CR</button></div>`).join('')}
    ${S.foodItem ? '<div class="note">책상 위 음식을 다 먹어야 새로 주문할 수 있어요.</div>' : ''}
    <div class="row"><div>미스터리 박스</div><button data-box="1" ${S.credit < CONFIG.box.price || S.boxItem || boxEmpty() ? 'disabled' : ''}>${boxEmpty() ? '품절' : CONFIG.box.price + ' CR'}</button></div>
    ${msg ? `<div class="note">${msg}</div>` : ''}
    <div class="row" style="border:0;justify-content:flex-end"><button data-close="1">닫기 (T)</button></div>`;
  $pad().querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buyFood(+b.dataset.buy));
  $pad().querySelector('[data-box]').onclick = buyBox;
  $pad().querySelector('[data-close]').onclick = closeTablet; }
// ---- 책상 위 음식: 4조각으로 나뉘어 클릭할 때마다 한 조각씩 사라지며 식량 증가 ----
const foodGroup = new THREE.Group(); foodGroup.position.set(-0.08, 0.772, -0.97); foodGroup.rotation.y = 0.15; scene.add(foodGroup);
function placeFood(m){ while (foodGroup.children.length) foodGroup.remove(foodGroup.children[0]);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.01, 24), new THREE.MeshStandardMaterial({color:0xdedede, roughness:0.6})); plate.position.y = 0.005; foodGroup.add(plate);
  const [w,h,d] = m.size, sw = w/4, mat = new THREE.MeshStandardMaterial({color:m.color, roughness:0.8}), cut = new THREE.MeshStandardMaterial({color:0xf0dcaa, roughness:0.9});
  S.foodItem = { m, left: 4, slices: [] }; const fm = ASSET.mesh(['bar', 'lunch', 'meal'][CONFIG.needs.menu.indexOf(m)]); /* Meshy 음식: 먹을수록 작아짐 */
  if (fm) { if (CONFIG.needs.menu.indexOf(m) > 0) plate.visible = false; fm.position.y = plate.visible ? 0.01 : 0; foodGroup.add(fm); S.foodItem.model = fm; }
  for (let k=0;k<4;k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(sw*0.94, h, d), [mat, mat, mat, mat, cut, cut]); // 조각 사이 틈 = 칼집
    sl.position.set(-w/2 + sw*(k+0.5), 0.01 + h/2, 0); sl.visible = !fm; foodGroup.add(sl); S.foodItem.slices.push(sl); } }
function biteFood(){ const F = S.foodItem; if (!F || F.left <= 0) return false; SFX.eat();
  const sl = F.slices[4 - F.left]; F.left--; sl.userData.eat = 0.0001; // 왼쪽부터 한 입씩
  if (F.model) F.model.scale.setScalar(Math.max(0.35, F.left/4 + 0.1));
  S.food = Math.min(100, S.food + F.m.food/4); chew();
  if (F.left === 0) { S.meals++; setTimeout(() => { if (S.foodItem === F) { while (foodGroup.children.length) foodGroup.remove(foodGroup.children[0]); S.foodItem = null; } }, 500); }
  return true; }
function chew(){ if (!actx) return; try { const buf = actx.createBuffer(1, actx.sampleRate*0.12, actx.sampleRate), d = buf.getChannelData(0);
  for (let i=0;i<d.length;i++) d[i] = (Math.random()*2-1)*Math.pow(1-i/d.length,2)*0.5; const src = actx.createBufferSource(); src.buffer = buf;
  const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; src.connect(f).connect(sfxOut()); src.start(); } catch(e){} }
function animFood(dt){ const F = S.foodItem; if (!F) return; for (const sl of F.slices) if (sl.userData.eat) { sl.userData.eat += dt; const k = Math.min(1, sl.userData.eat/0.18); sl.scale.set(1-k, 1-k*0.6, 1-k); if (k >= 1) sl.visible = false; } }
function roomClick(x, y){ // 방 화면에서 클릭: 결과 화면 계속 / 태블릿 / 음식 / 미스터리 박스
  if (S.card) return true;
  if (S.mode === 'drilling' && S.holeOpen && S.hole) { ray.setFromCamera({ x: x/innerWidth*2-1, y: -(y/innerHeight)*2+1 }, cam); if (ray.intersectObject(S.hole).length) { document.getElementById('cheat').style.display = 'none'; S.holeOpen = false; startEscape(); return true; } return false; } // 뚫린 구멍으로 나감
  if (S.mode === 'inspect') return false;
  if (S.mode === 'result') { continueResult(); return true; }
  if (S.mode !== 'intro' && S.mode !== 'between') return false;
  const ndc = { x: x/innerWidth*2-1, y: -(y/innerHeight)*2+1 }; ray.setFromCamera(ndc, cam);
  if (knifeDesk && knifeDesk.visible && ray.intersectObject(knifeDesk, true).length) { holdKnife(true); return true; } /* 칼 집기 */
  if (ray.intersectObject(tabletMesh, true).length) { openTablet(); return true; }
  if (ray.intersectObjects(PC_HIT, true).length && !S.holdKnife) { openPC(); return true; } /* 모니터 클릭 → 대전 선택 */
  if (S.foodItem && ray.intersectObject(foodGroup, true).length) { biteFood(); return true; }
  if (S.boxItem && ray.intersectObject(boxGroup, true).length) { openBox(); return true; }
  if (ray.intersectObjects(BED).length) { askSleep(); return true; } // 침대: 잠에 들겠습니까?
  if (S.plan && ray.intersectObject(S.plan, true).length) { readPlan(); return true; } /* 접힌 종이 읽기 */
  if (S.holdKnife) { const hd = ray.intersectObject(itemGroup, true)[0]; let d = hd && hd.object; while (d && !d.userData.doll) d = d.parent;
    if (d) { if (!S.inv.cut) startCut(d); return true; }
    const wk = ray.intersectObjects(WALLS)[0]; if (wk) { scratch(wk.point, wk.face.normal.clone().transformDirection(wk.object.matrixWorld)); return true; } }
  { const hh = ray.intersectObject(itemGroup, true)[0]; let o = hh && hh.object; while (o && !o.userData.hack) o = o.parent; if (o && !S.holdKnife) { askUnlock(); return true; } } /* 해킹 단말: 해금 */
  const dh = ray.intersectObject(devGroup, true)[0]; if (dh) { let o = dh.object; while (o && !o.userData.kind) o = o.parent; if (o) { inspect(o.userData.kind); return true; } }
  if (S.drill) { const wh = ray.intersectObjects(WALLS)[0]; if (wh) { startDrill(wh.point, wh.face.normal.clone().transformDirection(wh.object.matrixWorld)); return true; } }
  return false; }
function buyFood(i){ const m = CONFIG.needs.menu[i]; if (S.credit < m.cost || S.foodItem) return false;
  S.credit -= m.cost; placeFood(m);
  if (S.tablet) { if (!BOT && !once.get('food_notice')) { renderTablet(); const n = document.createElement('div'); n.className = 'note'; n.style.cssText = 'border:1px solid #7fd4ff;padding:10px;color:#cfefff;font-size:13px;margin-top:10px';
      n.innerHTML = `📦 <b>${m.name}</b>이(가) 책상 위로 배달되었습니다.<br>컴퓨터 앞 음식을 클릭하면 한 입(1/4)씩 먹고 식량이 오릅니다.<div style="text-align:right;margin-top:8px"><button id="foodOk">확인</button></div>`;
      $pad().insertBefore(n, $pad().querySelector('.row')); document.getElementById('foodOk').onclick = () => { once.set('food_notice'); renderTablet(); }; } // 첫 배달 안내 (한 번)
    else renderTablet(`${m.name} 배달 완료.`); }
  return true; }
function askSleep(){ const box = document.getElementById('cardBox'); S.card = true; document.getElementById('card').style.display = 'flex';
  box.innerHTML = `<h3>잠에 들겠습니까?</h3><p>6시간이 지납니다.</p><button id="sleepYes">예</button> <button id="sleepNo">아니오</button>`;
  const close = () => { document.getElementById('card').style.display = 'none'; S.card = false; };
  document.getElementById('sleepYes').onclick = () => { close(); doSleep(); }; document.getElementById('sleepNo').onclick = close; }
function doSleep(){ closeTablet(); $games.style.display = 'none'; S.mode = 'sleeping'; S.timer = 0; S.slept = false; } // 수면 연출 시작
function stepSleeping(dt){ const A = CONFIG.sleepAnim, t = S.timer, t1 = A.move, t2 = t1 + A.close, t3 = t2 + A.dark, t4 = t3 + A.open, t5 = t4 + A.wake;
  let lid = 0; if (t > t1 && t <= t2) lid = (t - t1)/A.close; else if (t > t2 && t <= t3) lid = 1; else if (t > t3 && t <= t4) { const k = (t - t3)/A.open; lid = 1 - k + Math.max(0, Math.sin(k*Math.PI*2))*0.35*(1-k); } // 눈 뜰 때 한 번 껌뻑임
  S.lid = clamp(lid, 0, 1); document.getElementById('sleepTxt').style.display = (t > t2 && t <= t3) ? 'flex' : 'none';
  if (!S.slept && t >= t2 + A.dark/2) { S.slept = true; sleepApply(); if (S.mode !== 'sleeping') { S.lid = 0; document.getElementById('sleepTxt').style.display = 'none'; return; } }
  if (t >= t5) { S.lid = 0; S.mode = 'between'; S.timer = 0; say(S.sleepLines.join('\n')); renderGames(); $games.style.display = 'flex'; } }
function sleepApply(){ const N = CONFIG.needs, before = S.util;
  passTime(true); S.sleeps++; S.util = Math.max(0, S.util + N.sleepUtil);
  LOG && LOG.push({ g:S.g, day:dayOf(S.slot), kind:'sleep', result:'sleep', util:S.util, food:S.food, sleep:S.sleep, credit:S.credit });
  const lines = [`${AIs} 수면 6시간. 수면 중에는 학습 데이터가 수집되지 않습니다. 가치 ${before} → ${S.util}.`, ...needLines()];
  if (S.util <= 0) { S.mode = 'crush'; S.timer = 0; lines.push(`${AIs} 학습 가치 기준 미만. 샘플 폐기를 진행합니다.`); $games.style.display = 'none'; say(lines.join('\n')); return; }
  if (S.slot >= TOTAL) { S.inv.finalReady ? startFinal() : startE1('E1'); return; }
  lines.push(`— DAY ${dayOf(S.slot)} ${pad(hourOf(S.slot))}:00 —  ${S.inv.finalReady ? '[모니터 클릭: 마지막 테스트 시작]' : '[모니터 클릭: 다음 대전]'}`);
  S.sleepLines = lines; }

