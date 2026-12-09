/* SAMPLE — main */
// =====================================================================
// UI · 흐름
// =====================================================================
const $hud = document.getElementById('hud'), $msg = document.getElementById('msg'), $ov = document.getElementById('overlay'), $games = document.getElementById('games');
$msg.addEventListener('mousedown', e => { e.stopPropagation(); $msg.innerHTML = ''; }); $msg.addEventListener('touchstart', e => { e.stopPropagation(); $msg.innerHTML = ''; }, { passive: true }); /* 클릭하면 사라짐 */
const say = t => { $msg.innerHTML = t; if (t && t.includes('AI ▸')) SFX.blip(); }, pad = (n,l=2) => String(n).padStart(l,'0'), AIs = '<span class="ai">AI ▸</span>';
const barHTML = (v, below, big) => `<span class="bar${big ? ' big' : ''}"><i style="width:${clamp(v,0,100)}%;background:${v < below/2 ? '#ff3b2f' : v < below ? '#ffb000' : '#7fdc8a'}"></i></span>`;
function hud(){ const g = Math.min(S.slot, TOTAL-1), N = CONFIG.needs;
  $hud.innerHTML = `<span>SAMPLE <b>#${sno()}</b></span><span>DAY <b>${dayOf(g)}</b> · ${pad(hourOf(g))}:00</span><span class="gauge">가치${barHTML(S.util, 40, true)}</span><span class="cr">CR <b>${S.credit}</b></span><span>식량${barHTML(S.food, N.food.debuffBelow)}</span><span>수면${barHTML(S.sleep, N.sleep.debuffBelow)}</span>`; updScoreBoard(); }
function renderGames(){ $games.style.visibility = GAMES.length > 1 ? 'visible' : 'hidden'; $games.innerHTML = GAMES.map((k,i) => `<button data-g="${k}" class="${S.sel===k?'on':''}">${i+1} · ${CONFIG[k].name} <small>AI LV ${S.lib[k].lv}</small></button>`).join('');
  [...$games.children].forEach(b => b.onclick = () => setGame(b.dataset.g)); }
function openPC(){ if (S.mode !== 'intro' && S.mode !== 'between') return; S.pc = true; SFX.blip && SFX.blip();
  if (S.inv.finalReady) { /* 준비 상태: 일반 대전 대신 마지막 테스트만 */
    document.getElementById('pcScr').innerHTML = `<h3>SAMPLE #${sno()} · 마지막 테스트</h3><p style="color:#8fbfa0;font-size:13px;line-height:1.6">닷지+데스매치 → 레이스+닷지 → RPG 사냥 후 보스 레이드<br>목숨 3개 · 진 단계만 다시 · 마지막 날이 끝나면 자동으로 시작됩니다</p><button class="g" id="pcFinal"><span>마지막 테스트 시작</span><small>준비 완료</small></button><button class="x" id="pcX">나가기</button>`;
    document.getElementById('pcFinal').onclick = () => { closePC(); startFinal(); }; document.getElementById('pcX').onclick = closePC; document.getElementById('pc').style.display = 'flex'; return; }
  document.getElementById('pcScr').innerHTML = `<h3>SAMPLE #${sno()} · 대전 선택</h3>` + GAMES.map(k => `<button class="g" data-g="${k}"><span>${CONFIG[k].name}</span><small>AI LV ${S.lib[k].lv}${S.lib[k].cleared ? ' · ●' : ''}</small></button>`).join('') + `<button class="x" id="pcX">나가기</button>`;
  document.querySelectorAll('#pc .g').forEach(b => b.onclick = () => { closePC(); setGame(b.dataset.g); startGame(); });
  document.getElementById('pcX').onclick = closePC; document.getElementById('pc').style.display = 'flex'; }
function closePC(){ S.pc = false; document.getElementById('pc').style.display = 'none'; }
function setGame(k){ if (!CONFIG[k]) return; S.sel = k; renderGames(); }
function score(){ const C = CONFIG.score; return S.g*C.perGame + S.wins*C.perWin + (dayOf(Math.max(0,S.slot-1))-1)*C.perDay + (S.losses===0 && S.slot>=TOTAL ? C.perfectBonus : 0); }
function rank(sc){ for (const [min,p] of CONFIG.rankTable) if (sc >= min) return p; return 99; }
function onAction(){ if (S.tablet || S.tut || S.card || S.pc) return; if (S.mode === 'result') continueResult(); else if (S.mode === 'intro' || S.mode === 'between') startGame(); }
const once = { get(k){ try { return localStorage.getItem('sample_' + k) === '1'; } catch(e) { return !!once[k]; } }, set(k){ once[k] = true; try { localStorage.setItem('sample_' + k, '1'); } catch(e){} } }; // 한 번만 보여 줄 안내 (브라우저에 기억)
const KC = (keys, on) => `<div class="keys">${keys.map(k => `<div class="kc ${k ? (on && on.includes(k) ? 'on' : '') : 'e'}">${k || ''}</div>`).join('')}</div>`;
const WASD = KC(['', 'W', '', 'A', 'S', 'D'], ['W','A','S','D']), ARROWS = KC(['', '↑', '', '←', '↓', '→'], ['↑','←','↓','→']);
const MOUSE = `<div class="ico"><svg width="34" height="46" viewBox="0 0 34 46"><rect x="2" y="2" width="30" height="42" rx="15" fill="none" stroke="#889" stroke-width="2"/><path d="M17 2 V18 M2 18 H32" stroke="#889" stroke-width="2"/><path d="M4 16 A14 14 0 0 1 17 3 V18 H4 Z" fill="#9dffb8"/></svg></div>`;
const TUTS = {
  dodge: { title: '닷지', sub: '같은 탄막을 나란히 피함 · 먼저 맞는 쪽이 패배', rows: [[WASD, '<b>이동</b> — WASD 또는 방향키'], [ARROWS, '방향키도 같음']], mob: '폰: 화면을 누른 채 끌어서 이동' },
  duel:  { title: '데스매치', sub: '한 경기장에서 맞붙음 · 먼저 3번 맞는 쪽이 패배', rows: [[WASD, '<b>이동</b> — WASD 또는 방향키'], [MOUSE, '<b>사격</b> — 자동 (상대를 향해 계속 발사)<br><small>움직임으로 탄을 피하고 엄폐물을 활용하세요</small>']], mob: '폰: 화면을 누른 채 끌어서 이동 · 사격은 자동' },
  rpg:   { title: 'RPG', sub: '30초 사냥으로 성장 → AI가 키운 개체와 5초 자동 결투', rows: [[WASD, '<b>이동</b> — WASD 또는 방향키 (칼은 자동으로 휘두름)'], [ARROWS, '구역마다 떨어지는 장비가 다름: 머리 · 상의 · 하의 · 신발']], mob: '폰: 화면을 누른 채 끌어서 이동' },
  race:  { title: '레이스', sub: '같은 트랙을 동시에 달림 · 3바퀴 먼저 완주하면 승리', rows: [[KC(['', 'W', '', '', 'S', ''], ['W','S']), '<b>가속 / 브레이크</b> — W·S 또는 ↑·↓'], [KC(['', '', '', 'A', '', 'D'], ['A','D']), '<b>조향</b> — A·D 또는 ←·→'], ['<div class="ico" style="color:#ffd23a;font-size:22px">┃</div>', '<b>체크포인트</b> — 노란 선을 순서대로 지나야 한 바퀴']], mob: '폰: 좌우로 끌어 조향 · 자동 가속' },
};
function showTut(k){ const T = TUTS[k], box = document.getElementById('tutBox');
  box.innerHTML = `<h2>${T.title} — 조작 방법</h2><div class="sub">${T.sub}</div>${T.rows.map(r => `<div class="row">${r[0]}<div>${r[1]}</div></div>`).join('')}<div class="mob">${T.mob}</div><button id="tutOk">확인</button>`;
  document.getElementById('tut').style.display = 'flex'; S.tut = true;
  document.getElementById('tutOk').onclick = () => { document.getElementById('tut').style.display = 'none'; S.tut = false; once.set('tut_' + k); startGame(); }; }
function startFinal(){ $games.style.display = 'none'; /* S.sel은 일반 게임 그대로 둠 (대기 화면이 S.lib[S.sel]을 읽음) */ S.game = GAME_REG.final.make(); S.mode = 'play'; say(`${AIs} 모든 게임에서 학습 목표에 도달했습니다.\n${AIs} 마지막 테스트를 진행합니다.`); }
/* 테스트용 빌드(window.DEMO_FINAL): 새 게임을 시작하면 특전 8개 전부 해금 + 3개 게임 LV10 승리 → 마지막 테스트 준비 상태로 바로 진입 */
function demoFinal(){ const I = S.inv; I.term = true; attachTerminal(); for (const h of CONFIG.hacks) I.installed[h.id] = true; drawTerm();
  for (const k of ['dodge', 'duel', 'rpg']) { S.lib[k].lv = 10; S.lib[k].cleared = true; } S.g = 30; S.wins = 30; S.slot = 30; I.finalReady = true; S.credit += CONFIG.final.prepCredit;
  updLamps(); hud(); say(`${AIs} [테스트 빌드] 해킹 특전 8개 해금 · 3개 게임 LV10 승리 상태입니다.\n${AIs} 마지막 테스트를 준비하십시오. 준비 지원금 ${CONFIG.final.prepCredit} 크레딧 지급.\n[모니터 클릭: 마지막 테스트 시작 · 태블릿: 식사·수면]`); }
function finalOver(res){ S.finStage = res === 'win' ? 3 : ((S.game && S.game.stage) || 0) + 1; S.game = null; startE1(res === 'win' ? 'E5' : 'E3'); } /* 통과 → E5(LV 11) / 실패 → E3(LV 10) */
function startGame(){
  if (S.tut) return;
  if (BOT) S.sel = TEST.botGame();
  if (!BOT && S.lib[S.sel].lv === 1 && !once.get('tut_' + S.sel)) { showTut(S.sel); return; } // LV1 첫 대전: 조작 안내 한 번
  $games.style.display = 'none'; saveRun(S.sel); /* 대전 중 종료하면 다음에 패배로 처리 */
  S.game = GAME_REG[S.sel].make(); S.mode = 'play';
  say(GAME_REG[S.sel].intro());
}
function endGame(){
  const G = S.game, res = G.over, before = S.util, L = S.lib[G.kind], C = CONFIG[G.kind], prev = L.lv;
  if (res === 'win') { S.wins++; S.credit += CONFIG.credit.win; S.util = Math.min(CONFIG.util.max, S.util + CONFIG.util.win); if (prev >= C.levels.length) L.cleared = true; L.lv = Math.min(C.levels.length, L.lv + 1); } // cleared: LV10(마스터)에서 승리
  else { S.losses++; S.util = Math.max(0, S.util + CONFIG.util.lose); }
  if (res === 'win') SFX.win(); else SFX.lose();
  LOG && LOG.push({ g:S.g, day:dayOf(S.slot), kind:G.kind, lv:prev, result:res, time:+G.t.toFixed(2), util:S.util, newMoves:G.newMoves, mimicUses:G.mimicUses, sudden:G.sudden, dev: G.devN ? +(G.devSum/G.devN).toFixed(1) : null, recovers: G.recovers||0, stuck: +(G.stuckT||0).toFixed(1), food:S.food, sleep:S.sleep, credit:S.credit, delay:+inputDelay().toFixed(3) });
  S.g++; passTime(false);
  const lines = [ res==='win' ? `${AIs} 승리 확인. 크레딧 ${CONFIG.credit.win} 지급.` : `${AIs} 패배 확인. 샘플 가치 ${before} → ${S.util}.` ];
  lines.push(L.lv > prev ? `${AIs} 학습 완료: ${C.name} AI LV ${prev} → ${L.lv}${L.lv>=10?' (MASTER)':''} · 당신의 동작 ${G.newMoves}개 기록 (누적 ${L.id}개)`
                         : `${AIs} ${C.name} AI LV ${L.lv}${L.lv>=10?' (MASTER)':''} 유지 · 당신의 동작 ${G.newMoves}개 기록 (누적 ${L.id}개)`);
  let next = 'between';
  if (S.util <= 0) { next = 'crush'; lines.push(`${AIs} 학습 가치 기준 미만. 샘플 폐기를 진행합니다.`); }
  else if (!S.inv.finalReady && GAMES.filter(k => S.lib[k].cleared).length >= CONFIG.e5Need) { S.inv.finalReady = true; S.credit += CONFIG.final.prepCredit; /* 2026-12-09 바로 시작하지 않고 준비 시간 */
    lines.push(`${AIs} 3개 게임에서 학습 목표에 도달했습니다. 마지막 테스트를 준비하십시오.`, `${AIs} 준비 지원금 ${CONFIG.final.prepCredit} 크레딧 지급. 식사·수면·해킹 특전을 정비한 뒤 모니터에서 시작하십시오.`); } /* C안: 아무 게임 3개의 마스터를 이기면 */ // 모든 게임의 마스터를 이김 → 모든 실험 통과
  if (next === 'between' && S.slot >= TOTAL) next = S.inv.finalReady ? 'final' : 'E1'; /* 준비 상태면 14일 생존 엔딩은 잠기고 마지막 테스트가 강제 시작 */
  else if (next !== 'between') {} /* 2026-12-09 E3(무패) 삭제 */
  else { lines.push(...needLines()); lines.push(`— 6시간 경과 · DAY ${dayOf(S.slot)} ${pad(hourOf(S.slot))}:00 —  ${S.inv.finalReady ? '[모니터 클릭: 마지막 테스트 시작 · 태블릿 클릭: 식사·수면]' : '[모니터 클릭: 다음 대전 · 태블릿 클릭: 식사·수면 · 음식 클릭: 먹기]'}`); }
  // 결과 화면: 모니터에 승패와 '플레이 데이터 저장됨'을 보여 주고, 클릭하면 기본 화면(방)으로
  S.result = { res, name: C.name, t: G.t, prev, lv: L.lv, moves: G.newMoves, total: L.id, utilA: before, utilB: S.util, credit: res === 'win' ? CONFIG.credit.win : 0, lines, next };
  S.mode = 'result'; S.timer = 0;
}
function continueResult(){ const R = S.result; if (!R) return;
  if (R.next === 'crush') { S.mode = 'crush'; S.timer = 0; say(R.lines.join('\n')); return; }
  if (R.next === 'final') { startFinal(); return; } /* 마지막 날이 끝나면 강제 시작 */
  if (R.next === 'E1') { startE1(R.next); return; }
  say(R.lines.join('\n')); S.mode = 'between'; S.timer = 0; renderGames(); $games.style.display = 'flex'; }
function drawResult(){ const R = S.result; if (!R) return; const win = R.res === 'win';
  cx.fillStyle = 'rgba(0,0,0,0.72)'; cx.fillRect(0,0,640,480);
  cx.fillStyle = '#0c0f0e'; cx.fillRect(110,90,420,300); cx.strokeStyle = win ? '#9dffb8' : '#ff5a4a'; cx.lineWidth = 2; cx.strokeRect(111,91,418,298);
  label(win ? '승리' : '패배', 320, 150, win ? '#9dffb8' : '#ff5a4a', 'center', 40);
  label(`${R.name} · ${R.t.toFixed(1)}초`, 320, 184, '#aaa', 'center', 15);
  label(`AI LV ${R.prev}${R.lv > R.prev ? ` → ${R.lv}` : ' 유지'}${R.lv >= 10 ? ' MASTER' : ''}`, 320, 222, '#ff7a6a', 'center', 17);
  label(`가치 ${R.utilA} → ${R.utilB}${R.credit ? `   ·   크레딧 +${R.credit}` : ''}`, 320, 252, '#ddd', 'center', 15);
  label(`당신의 동작 ${R.moves}개 기록 (누적 ${R.total}개)`, 320, 290, '#ffd23a', 'center', 15);
  if (Math.floor(performance.now()/600) % 2) label('클릭 — 계속', 320, 364, '#889', 'center', 13); }
const ENDINGS = { E5:'마지막 테스트 통과. LV 11 — 단 하나의 결과물로 보관되었습니다.', E3:'마지막 테스트 실패. LV 10 샘플들 사이에 보관되었습니다.', E2:'탈출 성공. 그리고 박스 밖에는…', E1:'14일째 생존. 실험 기간이 종료되었습니다.', E4:'샘플이 폐기되었습니다.' };
function finish(code){
  S.mode = 'end'; clearRun(); const sc = score(), r = rank(sc); if (code === 'E1') saveBrain(code); /* 보관된 뇌를 이 기기에 기록 */
  if (TEST) TEST.done = { ending:code, games:S.g, wins:S.wins, losses:S.losses, score:sc, rank:r, lv: Object.fromEntries(GAMES.map(k=>[k,S.lib[k].lv])), boxes: S.inv.boxes, hacks: Object.keys(S.inv.installed).length, slot: S.slot };
  $ov.style.display = 'flex';
  $ov.innerHTML = `<h1>${code}</h1><p>${ENDINGS[code]}</p><p>SAMPLE #${sno()} · ${S.g}판 · ${S.wins}승 ${S.losses}패 · DAY ${dayOf(Math.max(0,S.slot-1))} · 식사 ${S.meals}회 · 수면 ${S.sleeps}회</p><p>${GAMES.map(k=>`${CONFIG[k].name} AI LV ${S.lib[k].lv}`).join(' · ')}</p><p>총점 <b>${sc.toLocaleString()}</b> · <b id="rk">${code==='E2' ? 'ERROR' : S.no ? '순위 계산 중…' : `전체 상위 ${r}% (오프라인 추정)`}</b></p>${code==='E4'?'<div id="stamp">폐기 결정</div>':''}<button id="again">새 샘플 생성</button>`;
  if (S.no) NET.result(S.no, code, sc, (code==='E5'||code==='E3') ? (S.finStage||0) : 0, !!S.inv.finalReady).then(rk => { const e = document.getElementById('rk'); if (e) e.textContent = rankText(rk) || `전체 상위 ${r}% (오프라인 추정)`; if (TEST && TEST.done) TEST.done.server = rk; });
  { const btn = document.getElementById('again'); /* 2026-12-09 모든 엔딩: 새 샘플 / 처음 화면, E5만 엔딩 크레딧 */
    if (code === 'E5') { btn.textContent = '엔딩 크레딧'; btn.onclick = rollCredits; }
    else { btn.onclick = reset; const t = document.createElement('button'); t.id = 'toTitle'; t.textContent = '처음 화면으로'; t.onclick = toTitle; btn.after(t); } }
}
function toTitle(){ document.getElementById('credits').style.display = 'none'; reset(); showTitle(); }
/* 엔딩 크레딧 (형식만, 내용은 추후) — 다 올라가거나 클릭하면 처음 화면으로 */
const CREDITS = [['SAMPLE', ''], ['기획 · 디자인', '[이름]'], ['프로그래밍', '[이름]'], ['아트', '[이름]\n3D·픽셀 에셋: Meshy AI 활용'], ['사운드', '[이름]'], ['테스트', '[이름]'], ['Special Thanks', '[이름]'], ['', 'PROJECT G — 결과물 LV 11'], ['', 'Thank you for playing']];
function rollCredits(){ $ov.style.display = 'none'; const el = document.getElementById('credits'), dur = CONFIG.creditsTime;
  el.innerHTML = `<div class="roll" style="animation-duration:${dur}s">${CREDITS.map(([h, b]) => `<div class="blk">${h ? `<h4>${h}</h4>` : ''}${b ? `<p>${b.replace(/\n/g, '<br>')}</p>` : ''}</div>`).join('')}</div><small>클릭하면 건너뜁니다</small>`;
  el.style.display = 'block'; S.mode = 'credits'; const done = () => { if (S.mode === 'credits') toTitle(); };
  el.onclick = done; el.querySelector('.roll').addEventListener('animationend', done); }
function reset(){ finishOpen(); /* 탈출 뒤 새 샘플에 이전 박스가 남던 문제 */
  while (foodGroup.children.length) foodGroup.remove(foodGroup.children[0]);
  clearItems3D(); clearDevices(); if (warehouse) warehouse.visible = false; outScene.fog = null; outScene.background = new THREE.Color(0x030303); if (S.myHole) { S.myHole.parent && S.myHole.parent.remove(S.myHole); S.myHole = null; } resetE1();
  Object.assign(S, { inv:freshInv(), boxItem:null, foodItem:null, result:null, sample:S.sample+1, lib:freshLib(), g:0, slot:0, util:CONFIG.util.start, credit:0, wins:0, losses:0, food:CONFIG.needs.food.start, sleep:CONFIG.needs.sleep.start, meals:0, sleeps:0, mode:'intro', timer:0, game:null }); store.set('counter', S.sample); S.scratches = []; makeEngrave(); netAssign();
  $ov.style.display = 'none'; startRespawn();
}
function intro(){ say(`${AIs} SAMPLE #${sno()} 생성 완료.\n${AIs} 컴퓨터로 대전을 진행하십시오. 승리 시 크레딧을 지급합니다.\n[모니터 클릭: 대전 선택 · 태블릿 클릭: 식사 주문·수면 · 음식 클릭: 먹기 · 이 창 클릭: 닫기]`); }

// ---------------- 루프 ----------------
function update(dt){ bgmTick(bgmWant(), S.paused || S.card || S.tut || (S.game && S.game.ready === false));
  applyInput(dt);
  if (S.mode === 'title' || S.paused) return;
  autoSave(dt);
  if (S.mode === 'play') { GAME_REG[S.game.kind].step(S.game, dt); if (S.game.over) S.game.kind === 'final' ? finalOver(S.game.over) : endGame(); }
  else if (S.mode === 'between' || S.mode === 'intro') { S.timer += dt; if (BOT && S.timer > (FAST?0:CONFIG.timing.resultWait)) { if (!TEST.botCare()) startGame(); } }
  else if (S.mode === 'result') { S.timer += dt; if (BOT && S.timer > (FAST?0:1.2)) continueResult(); }
  else if (S.mode === 'sleeping') { S.timer += dt; stepSleeping(dt); }
  else if (S.mode === 'escape') { S.timer += dt; stepEscape(dt); }
  else if (S.mode === 'assemble') stepAssemble(dt);
  else if (S.mode === 'cut') { S.timer += dt; stepCut(dt); }
  else if (S.mode === 'drilling') { S.timer += dt; stepDrilling(dt); }
  else if (S.mode === 'e1') { S.timer += dt; stepE1(dt); }
  else if (S.mode === 'crush') { S.timer += dt; stepCrush(dt); }
  else if (S.mode === 'respawn') { S.timer += dt; stepRespawn(dt); }
  animFood(dt); animBox(dt); animKnife(dt); if (S.mode === 'inspect' && DEV[S.inspect]) DEV[S.inspect].rotation.y += dt*0.8;
}
function render(){
  const A = CONFIG.sleepAnim, sleepPose = S.mode === 'sleeping' && S.timer < A.move + A.close + A.dark + A.open;
  const insp = (S.mode === 'inspect' || S.mode === 'assemble') ? DEV_POS[S.mode === 'assemble' ? 'part' : S.inspect] : null;
  const e1Up = S.mode === 'e1' && !S.inJar ? { p: new THREE.Vector3(-0.1, 1.35 + (S.timer > CONFIG.e1Anim.open + CONFIG.e1Anim.claw + CONFIG.e1Anim.grab ? (S.timer - (CONFIG.e1Anim.open + CONFIG.e1Anim.claw + CONFIG.e1Anim.grab))*1.8 : 0), 1.2), t: new THREE.Vector3(-0.1, 2.9, -0.3) } : null;
  const cutC = S.mode === 'cut' ? { p: S.cutAt.clone().add(new THREE.Vector3(0.03, 0.1, 0.24)), t: S.cutAt.clone().add(new THREE.Vector3(0.05, 0.0, 0)) } : null;
  const T = cutC ? cutC : e1Up ? e1Up : insp ? { p: insp.clone().add(new THREE.Vector3(-0.05, 0.2, 0.32)), t: insp.clone().add(new THREE.Vector3(0, 0.05, 0)) } : (S.mode === 'play' || S.mode === 'result') ? CAM_PLAY : sleepPose ? CAM_BED : CAM_ROOM; camPos.lerp(T.p, sleepPose ? 0.05 : 0.08); camTgt.lerp(T.t, sleepPose ? 0.05 : 0.08); cam.position.copy(camPos);
  const lh = (S.mode === 'sleeping' ? (S.lid || 0) : 0) * 50; document.getElementById('lidT').style.height = lh + 'vh'; document.getElementById('lidB').style.height = lh + 'vh';
  if (drill) drill.visible = S.mode !== 'play' && S.mode !== 'result' && !S.out && !S.holdKnife; updLamps();  updHeld();
  if (S.mode === 'drilling' && SET.shake) cam.position.add(new THREE.Vector3((Math.random()-0.5)*0.035, (Math.random()-0.5)*0.035, (Math.random()-0.5)*0.02)); // 박스가 흔들림
  if (S.mode === 'crush' && !S.out && SET.shake) cam.position.add(new THREE.Vector3((Math.random()-0.5)*0.03, (Math.random()-0.5)*0.03, 0));
  cam.lookAt(camTgt);
  tabletMesh.userData.scr.material.color.setHex((S.mode === 'intro' || S.mode === 'between') && Math.floor(performance.now()/700)%2 ? 0x3f9fc9 : 0x2a6f8f);
  lens.material.color.setHex(S.mode==='play' ? 0xff3b2f : (Math.floor(performance.now()/600)%2 ? 0xff3b2f : 0x551410));
  $msg.style.opacity = ((S.mode === 'play' && S.game.t > (S.game.kind === 'dodge' ? 1.5 : 3)) || S.out || ['result','sleeping','inspect','assemble','drilling','title'].includes(S.mode) || S.inJar || S.inVault) ? 0 : 1; $hud.style.opacity = (S.out || S.mode === 'sleeping' || S.mode === 'e1' || S.mode === 'title') ? 0 : 1;
  if (S.game) GAME_REG[S.game.kind].draw(S.game); else drawIdle();
  if (S.mode === 'play') sleepBlur();
  if (S.mode === 'result') drawResult();
  tex.needsUpdate = true; hud();
  if (S.mode === 'e1' && (S.e1code === 'E5' || S.e1code === 'E3') && (S.inVault || S.inWare || S.inJar)) { const c5 = e5Cam(); c5.aspect = cam.aspect; c5.updateProjectionMatrix(); renderer.render(S.inVault ? vaultScene : S.inWare ? outScene : jarScene, c5); }
  else if (S.inJar) { jarCam.aspect = cam.aspect; jarCam.updateProjectionMatrix(); e1Cam(); renderer.render(jarScene, jarCam); }
  else if (S.out && S.mode === 'escape') { escapeCam(); renderer.render(outScene, outCam); }
  else if (S.out) { { const sk = SET.shake ? shake : 0; outCam.position.set(3.7 + (Math.random()-0.5)*sk, stackTop + 1.9 + (Math.random()-0.5)*sk, 4.6); } outCam.lookAt(0, stackTop + 1.0, 0); renderer.render(outScene, outCam); }
  else renderer.render(scene, cam);
}
let last = performance.now();
function frame(now){ const dt = Math.min(0.05, (now-last)/1000); last = now; try { update(dt); render(); } catch(e) { console.error(e); if (TEST) TEST.err.push(String(e.stack||e)); } requestAnimationFrame(frame); }
S.scratches = []; makeEngrave(); renderGames();
/* Meshy 3D 에셋 (아트 톤 A, 2026-12-08). 파일이 없거나 실패하면 기존 도형. 회전·크기는 여기 표에서만 조정 */
const ASSET_SPEC = {
  brain: { fit: 'h', size: 0.18 }, doll: { fit: 'h', size: 0.12 },
  knife: { fit: 'max', size: 0.17, rot: [0, -Math.PI/2, 0], center: true }, drill: { fit: 'max', size: 0.15, rot: [0, -Math.PI/2, 0], center: true }, /* 날·비트가 -z(앞) */
  part: { fit: 'h', size: 0.11 }, core: { fit: 'h', size: 0.065 }, box: { fit: 'h', size: 0.13 },
  bar: { fit: 'max', size: 0.13 }, lunch: { fit: 'max', size: 0.24 }, meal: { fit: 'max', size: 0.26 },
  tablet: { fit: 'max', size: 0.27, sy: 0.35 }, /* 원본이 너무 두꺼워 납작하게 */ terminal: { fit: 'max', size: 0.11, center: true },
  claw: { fit: 'h', size: 0.7 }, hand: { fit: 'max', size: 0.21, center: true }, press: { fit: 'max', size: 2.05 }, jarbase: { fit: 'max', size: 0.56 },
};
const ASSET_ON = false; /* 2026-12-08 외형 롤백: Meshy 에셋은 대기. true로 바꾸면 다시 적용 */
if (ASSET_ON) for (const [k, sp] of Object.entries(ASSET_SPEC)) ASSET.load(k, `assets/${k}.json`, sp).then(a => { if (!a) return; if (k === 'tablet') applyTabletModel(); if (k === 'claw') applyClawModel(); if (k === 'press') applyPressModel(); });
if (TEST) { if (/[?&]net=/.test(location.search)) netAssign(); intro(); TEST.boot(); } /* 테스트는 net= 를 줄 때만 서버 사용(실서버 오염 방지) */ else { showTitle(); requestAnimationFrame(frame); } /* 출시: 타이틀 화면부터 */
