/* SAMPLE — games/final: 마지막 테스트 (2026-12-09)
// =====================================================================
// E5 조건(마스터 3개)을 채우면 진행. 게임을 합친 3단계, 목숨 3개, 진 단계만 다시.
//  1단계 닷지+데스매치: 쏟아지는 불꽃탄 속에서 AI와 자동 사격전
//  2단계 레이스+닷지: 불꽃탄을 피하며 AI 카트와 3바퀴 (맞으면 크게 감속)
//  3단계 RPG+데스매치: 45초 사냥으로 성장 → 화면 가운데 고정된 거대한 AI(나를 학습한 AI)를 자동 조준 사격으로 레이드
//     보스 공격은 각 게임에서 배운 것: 탄막(닷지) → 예측 사격(데스매치) → 몬스터 소환(RPG) → 카트 고블린 돌진(레이스)
//     보스는 사냥 단계에서 AI가 모은 장비를 장착(공격력·방어력이 오름, 너무 세지 않게 비율을 낮춤)
//  통과 → E5(LV 11), 목숨을 다 쓰면 → E3(LV 10)
// ===================================================================== */
const FIN_TITLE = ['1단계 · 탄막 속 사격전', '2단계 · 탄막 레이스', '3단계 · 성장 후 레이드'];
function finSub(k, lv){ const L = S.lib[k], keep = L.lv; L.lv = lv; const g = GAME_REG[k].make(); L.lv = keep; return g; } /* 고정 난이도로 하위 게임 생성 */
function newFinal(){ const G = { kind: 'final', stage: 0, lives: CONFIG.final.lives, over: null, newMoves: 0, mimicUses: 0 }; finStage(G); return G; }
function finStage(G){ const C = CONFIG.final; G.card = 0.6; G.ready = false; /* 준비되면 클릭해서 시작 */ G.env = []; G.envT = 0; G.st = 0; G.sub = null; G.boss = null;
  if (G.stage === 0) G.sub = finSub('duel', C.lv[0]);
  else if (G.stage === 1) G.sub = finSub('race', C.lv[1]);
  else { G.sub = finSub('rpg', C.lv[2]); G.phase = 'hunt'; } }
/* 불꽃탄(닷지): 가장자리에서 경기장 안쪽을 향해 날아옴 */
function finSpawnEnv(G, rate, sp, dt){ G.envT -= dt; while (G.envT <= 0) { G.envT += 1/rate; const s = Math.floor(rng()*4), u = rng();
  const p = s === 0 ? [u*DW, -6] : s === 1 ? [DW+6, u*DH] : s === 2 ? [u*DW, DH+6] : [-6, u*DH], tx = DW*(0.2 + rng()*0.6), ty = DH*(0.2 + rng()*0.6), d = Math.hypot(tx-p[0], ty-p[1]);
  G.env.push({ x: p[0], y: p[1], vx: (tx-p[0])/d*sp, vy: (ty-p[1])/d*sp }); } }
function finMoveEnv(G, dt){ for (const b of G.env) { b.x += b.vx*dt; b.y += b.vy*dt; } G.env = G.env.filter(b => b.x > -20 && b.x < DW+20 && b.y > -20 && b.y < DH+20 && !b.dead); }
function finLose(G){ G.lives--; SFX.lose && SFX.lose(); if (G.lives <= 0) { CONFIG.rpg.huntTime = G.keepHunt || CONFIG.rpg.huntTime; G.over = 'lose'; return; } G.retry = true; finStage(G); }
function finWin(G){ if (G.stage === 2) { G.over = 'win'; return; } G.stage++; finStage(G); }
function stepFinal(G, dt){ const C = CONFIG.final; if (!G.ready) { if (BOT) G.ready = true; return; } if (G.card > 0) { G.card -= dt; return; } G.st += dt;
  if (G.stage === 0) { const D = G.sub; stepDuel(D, dt); finSpawnEnv(G, C.env1.rate, C.env1.speed, dt); finMoveEnv(G, dt);
    for (const b of G.env) for (const A of [D.you, D.ai]) if (!b.dead && A.hitT <= 0 && Math.hypot(b.x-A.x, b.y-A.y) < CONFIG.duel.r + 3) { b.dead = true; A.hp--; A.hitT = 0.4; if (A === D.you) { D.shakeT = 0.3; D.hurtT = 0.35; } }
    if (D.you.hp <= 0) D.over = 'lose'; else if (D.ai.hp <= 0) D.over = 'win';
    if (D.over) D.over === 'win' ? finWin(G) : finLose(G); return; }
  if (G.stage === 1) { const R = G.sub; stepRace(R, dt); finSpawnEnv(G, C.env2.rate, C.env2.speed, dt); finMoveEnv(G, dt);
    for (const b of G.env) for (const c of [R.you, R.ai]) if (!b.dead && !(c.stun > 0) && Math.hypot(b.x-c.x, b.y-c.y) < 10) { b.dead = true; c.vx *= C.env2.slow; c.vy *= C.env2.slow; c.stun = 0.5; }
    for (const c of [R.you, R.ai]) c.stun = Math.max(0, (c.stun || 0) - dt);
    if (R.over) R.over === 'win' ? finWin(G) : finLose(G); return; }
  /* 3단계 */
  const P = G.sub;
  if (G.phase === 'hunt') { if (!G.keepHunt) G.keepHunt = CONFIG.rpg.huntTime; CONFIG.rpg.huntTime = C.hunt; P.t += dt;
    P.you.dir = rpgInput(P, dt); aiHunt(P, dt); huntStep(P, P.you, dt, false); huntStep(P, P.ai, dt, true);
    if (P.t >= C.hunt) { CONFIG.rpg.huntTime = G.keepHunt; finBossStart(G); } return; }
  finBossStep(G, dt); }
/* ---- 보스: 나를 학습한 AI. 사냥한 AI의 처치 수만큼 체력이 늘어남 ---- */
function finBossStart(G){ const C = CONFIG.final, P = G.sub, st = rpgStats(P.you);
  G.phase = 'boss'; G.card = 0.6; G.ready = false; G.cardTxt = '보스 · 당신을 학습한 AI';
  let ga = 0, gd = 0; for (const z of RPG_Z) { const it = P.ai.gear[z.slot]; if (it) { if (z.stat === 'atk') ga += it.v; else gd += it.v; } } /* AI가 사냥한 장비 */
  G.boss = { x: DW/2, y: DH/2, r: 34, hp: C.boss.hp + C.boss.perKill*P.ai.kills, max: 0, ph: 0, phT: 0, fireT: 0, hitT: 0, gear: P.ai.gear, newGear: {}, gAtk: ga, gDef: gd,
    def: gd*C.boss.gearDef, atkMul: 1 + ga*C.boss.gearAtk }; G.boss.max = G.boss.hp; G.karts = [];
  G.pl = { x: DW/2, y: DH - 40, hp: st.hp*C.plHpMul, max: st.hp*C.plHpMul, /* 체력 절반 */ atk: st.atk, def: st.def, cd: 0, swing: 0, fx: 0, hitT: 0, dir: [0,0], face: [0,-1], gear: P.you.gear, newGear: {}, lv: P.you.lv, runT: 0 };
  G.bb = []; G.pb = []; G.mobs = []; G.bt = 0; G.hist = []; G.mirror = null; G.presses = []; G.pressT = 0; G.half = false; }
function finBossInput(G){ const p = G.pl, B = G.boss;
  if (!BOT) { let x = (keys.arrowright||keys.d?1:0) - (keys.arrowleft||keys.a?1:0), y = (keys.arrowdown||keys.s?1:0) - (keys.arrowup||keys.w?1:0);
    if (touch && Math.hypot(touch.dx,touch.dy) > 12) { x = touch.dx; y = touch.dy; } return norm([x, y]); }
  /* 봇: 다가오는 탄을 옆으로 피하고, 보스와 거리를 두고 돌기 */
  const th = duelThreat(p, G.bb, 0.15, null), dx = p.x - B.x, dy = p.y - B.y, d = Math.hypot(dx, dy) || 1, orbit = [-dy/d, dx/d], keep = d < 150 ? [dx/d, dy/d] : d > 220 ? [-dx/d, -dy/d] : [0,0];
  let fx = orbit[0]*0.6 + keep[0], fy = orbit[1]*0.6 + keep[1]; if (th) { fx += th[0]*3; fy += th[1]*3; } for (const m of G.mobs.concat(G.karts)) { const mx = p.x-m.x, my = p.y-m.y, md = Math.hypot(mx, my) || 1; if (md < 60) { fx += mx/md*1.8; fy += my/md*1.8; } }
  if (G.mirror) { const mx = p.x-G.mirror.x, my = p.y-G.mirror.y, md = Math.hypot(mx, my) || 1; if (md < 70) { fx += mx/md*2.5; fy += my/md*2.5; } }
  for (const w of G.presses) { const mx = p.x-w.x, my = p.y-w.y, md = Math.hypot(mx, my) || 1; if (md < 50) { fx += mx/md*3; fy += my/md*3; } }
  const wp = [p.x < 30 ? 1 : p.x > DW-30 ? -1 : 0, p.y < 30 ? 1 : p.y > DH-30 ? -1 : 0]; return norm([fx + wp[0]*2, fy + wp[1]*2]); }
function finBossStep(G, dt){ const C = CONFIG.final, B = G.boss, p = G.pl, K = C.boss; G.bt += dt;
  p.dir = finBossInput(G); if (p.dir[0] || p.dir[1]) p.face = p.dir.slice(); p.runT += (p.dir[0] || p.dir[1]) ? dt : 0;
  p.x = clamp(p.x + p.dir[0]*K.speed*dt, 10, DW-10); p.y = clamp(p.y + p.dir[1]*K.speed*dt, 10, DH-10);
  { const dx = p.x-B.x, dy = p.y-B.y, d = Math.hypot(dx, dy); if (d < B.r + 10) { p.x = B.x + dx/d*(B.r + 10); p.y = B.y + dy/d*(B.r + 10); } }
  p.hitT = Math.max(0, p.hitT - dt); B.hitT = Math.max(0, B.hitT - dt); p.fx = Math.max(0, p.fx - dt);
  /* 자동 사격(보스 조준) + 자동 칼(가까운 몬스터) */
  p.cd -= dt; if (p.cd <= 0) { p.cd = K.fireEvery; const a = Math.atan2(B.y-p.y, B.x-p.x); G.pb.push({ x: p.x, y: p.y, vx: Math.cos(a)*420, vy: Math.sin(a)*420, a }); }
  p.swing -= dt; if (p.swing <= 0) { p.swing = 0.45; let hit = false; for (const m of G.mobs) if (Math.hypot(m.x-p.x, m.y-p.y) < 28) { m.hp -= p.atk; m.hf = 0.12; hit = true; } if (hit) p.fx = 0.18; }
  for (const b of G.pb) { b.x += b.vx*dt; b.y += b.vy*dt; let tgt = null;
    for (const m of G.mobs) if (Math.hypot(b.x-m.x, b.y-m.y) < 8) { tgt = m; break; }
    if (tgt) { tgt.hp -= p.atk*0.5; tgt.hf = 0.1; b.dead = true; }
    else if (Math.hypot(b.x-B.x, b.y-B.y) < B.r) { B.hp -= p.atk*30/(30 + B.def); /* 보스 방어력(장비) */ B.hitT = 0.08; b.dead = true; G.dmgN = (G.dmgN || 0) + 1; } }
  G.pb = G.pb.filter(b => !b.dead && b.x > -10 && b.x < DW+10 && b.y > -10 && b.y < DH+10);
  /* 보스 공격: 단계가 돌아감 */
  B.phT += dt; if (B.phT > K.phaseTime) { B.phT = 0; B.ph = (B.ph + 1) % 4; B.fireT = 0; /* 2026-12-09 카트는 사라지지 않고 계속 달림 */
    if (B.ph === 3) for (let k = G.karts.length; k < K.karts; k++) { /* 부족한 만큼만 채움 (최대 K.karts대) */ const a = rng()*Math.PI*2; G.karts.push({ x: B.x + Math.cos(a)*60, y: B.y + Math.sin(a)*60, h: a, turnT: 0.6, cd: 0 }); } /* 카트 고블린 */ if (B.ph === 2) for (let k = 0; k < K.mobs; k++) { const a = k/K.mobs*Math.PI*2; G.mobs.push({ x: B.x + Math.cos(a)*50, y: B.y + Math.sin(a)*50, hp: K.mobHp, max: K.mobHp, cd: 0, hf: 0 }); } }
  B.fireT -= dt;
  if (B.ph === 0 && B.fireT <= 0) { B.fireT = 0.55; const n = 14, off = G.bt*0.7; for (let k = 0; k < n; k++) { const a = off + k/n*Math.PI*2; G.bb.push({ x: B.x, y: B.y, vx: Math.cos(a)*K.ringSpeed, vy: Math.sin(a)*K.ringSpeed }); } } /* 탄막 */
  if (B.ph === 1 && B.fireT <= 0) { B.fireT = 0.6; const d = Math.hypot(p.x-B.x, p.y-B.y), tt = d/K.aimSpeed, tx = p.x + p.dir[0]*K.speed*tt*0.8, ty = p.y + p.dir[1]*K.speed*tt*0.8, a0 = Math.atan2(ty-B.y, tx-B.x); /* 예측 사격 */
    for (const s of [-0.24, 0, 0.24]) G.bb.push({ x: B.x, y: B.y, vx: Math.cos(a0+s)*K.aimSpeed, vy: Math.sin(a0+s)*K.aimSpeed }); }
  for (const b of G.bb) { b.x += b.vx*dt; b.y += b.vy*dt; if (p.hitT <= 0 && Math.hypot(b.x-p.x, b.y-p.y) < 6) { b.dead = true; p.hp -= K.dmg*B.atkMul*30/(30 + p.def); p.hitT = 0.35; } }
  G.bb = G.bb.filter(b => !b.dead && b.x > -10 && b.x < DW+10 && b.y > -10 && b.y < DH+10);
  for (const m of G.mobs) { const dx = p.x-m.x, dy = p.y-m.y, d = Math.hypot(dx, dy) || 1; m.x += dx/d*K.mobSpeed*dt; m.y += dy/d*K.mobSpeed*dt; m.hf = Math.max(0, m.hf - dt); m.cd -= dt;
    if (d < 13 && m.cd <= 0 && p.hitT <= 0) { m.cd = 0.7; p.hp -= K.mobDmg*B.atkMul*30/(30 + p.def); p.hitT = 0.3; } }
  for (const c of G.karts) { c.turnT -= dt; if (c.turnT <= 0) { c.turnT = 1.0 + rng()*1.2; c.h += (rng() - 0.5)*2.6; } /* 무작위로 방향을 틀며 질주 */
    c.x += Math.cos(c.h)*K.kartSpeed*dt; c.y += Math.sin(c.h)*K.kartSpeed*dt;
    if (c.x < 14 || c.x > DW-14) { c.h = Math.PI - c.h; c.x = clamp(c.x, 14, DW-14); } if (c.y < 14 || c.y > DH-14) { c.h = -c.h; c.y = clamp(c.y, 14, DH-14); }
    c.cd -= dt; if (c.cd <= 0 && p.hitT <= 0 && Math.hypot(c.x-p.x, c.y-p.y) < 16) { c.cd = 0.8; p.hp -= K.kartDmg*B.atkMul*30/(30 + p.def); p.hitT = 0.4; p.x += Math.cos(c.h)*18; p.y += Math.sin(c.h)*18; } } /* 치이면 튕겨남 */
  for (let i = 0; i < G.mobs.length; i++) for (let j = i + 1; j < G.mobs.length; j++) { const a = G.mobs[i], b = G.mobs[j], dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx, dy) || 0.01; if (d < 22) { const f = (22 - d)/2; a.x -= dx/d*f; a.y -= dy/d*f; b.x += dx/d*f; b.y += dy/d*f; } } /* 서로 뭉치지 않게 */
  G.mobs = G.mobs.filter(m => m.hp > 0);
  /* ---- 체력 50% 기믹 (2026-12-09): 거울 샘플(3초 전 내 경로를 계속 따라옴, 사라지지 않음) + 압착 경고(무작위 지점, 2초 뒤 프레스) ---- */
  G.hist.push([p.x, p.y]); if (G.hist.length > K.mirrorDelay*60 + 5) G.hist.shift();
  if (!G.half && B.hp <= B.max*0.5) { G.half = true; G.halfFx = 1.6; G.mirror = { x: G.hist[0][0], y: G.hist[0][1], cd: 0 }; G.pressT = 0.5; if (typeof alarm === 'function') alarm(); }
  G.halfFx = Math.max(0, (G.halfFx || 0) - dt);
  if (G.mirror) { const M = G.mirror, h = G.hist[Math.max(0, G.hist.length - 1 - Math.round(K.mirrorDelay*60))]; M.x = h[0]; M.y = h[1]; M.cd -= dt;
    if (M.cd <= 0 && p.hitT <= 0 && Math.hypot(M.x-p.x, M.y-p.y) < 13) { M.cd = 0.6; p.hp -= K.mirrorDmg*B.atkMul*30/(30 + p.def); p.hitT = 0.4; } }
  if (G.half) { G.pressT -= dt; if (G.pressT <= 0) { G.pressT = K.pressEvery; const s = K.pressSize, made = []; /* 2026-12-09 한 번에 여러 개: 1개는 내 근처, 나머지는 맵 전체에 겹치지 않게 */
      for (let k = 0, tries = 0; k < K.pressCount && tries < 60; tries++) { const near = k === 0;
        const x = near ? clamp(p.x + (rng()-0.5)*90, s/2, DW - s/2) : s/2 + rng()*(DW - s), y = near ? clamp(p.y + (rng()-0.5)*90, s/2, DH - s/2) : s/2 + rng()*(DH - s);
        if (made.some(m => Math.abs(m.x - x) < s + 6 && Math.abs(m.y - y) < s + 6) || Math.hypot(x - B.x, y - B.y) < B.r + s/2) continue;
        const w = { x, y, t: -k*0.08 }; made.push(w); G.presses.push(w); k++; } }
    for (const w of G.presses) { w.t += dt; if (!w.hit && w.t >= K.pressWarn) { w.hit = true; G.shake = 0.25; if (Math.abs(p.x - w.x) < K.pressSize/2 + 4 && Math.abs(p.y - w.y) < K.pressSize/2 + 4) { p.hp -= K.pressDmg*30/(30 + p.def); p.hitT = 0.5; } } }
    G.presses = G.presses.filter(w => w.t < K.pressWarn + 0.45); }
  G.shake = Math.max(0, (G.shake || 0) - dt);
  if (B.hp <= 0) finWin(G); else if (p.hp <= 0 || G.bt > K.time) finLose(G); }
/* ---- 그리기 ---- */
function drawFinal(G){ const C = CONFIG.final;
  if (G.stage === 0) { drawDuel(G.sub); cx.save(); cx.translate(DX, DY); for (const b of G.env) fireball(b.x, b.y, G.st + b.x*0.01); cx.restore(); }
  else if (G.stage === 1) { drawRace(G.sub); cx.save(); cx.translate(DX, DY); for (const b of G.env) fireball(b.x, b.y, G.st + b.x*0.01); for (const c of [G.sub.you, G.sub.ai]) if (c.stun > 0) { cx.fillStyle = '#ffd23a'; for (let k = 0; k < 3; k++) { const a = G.st*8 + k*2.1; cx.fillRect(c.x + Math.cos(a)*12 - 1, c.y - 20 + Math.sin(a)*4, 3, 3); } } cx.restore(); }
  else if (G.phase === 'hunt') { const keep = CONFIG.rpg.huntTime; CONFIG.rpg.huntTime = C.hunt; drawRpg(G.sub); CONFIG.rpg.huntTime = keep; }
  else drawBoss(G);
  /* 아래 띠: 단계 · 목숨 */
  cx.fillStyle = 'rgba(0,0,0,0.75)'; cx.fillRect(0, 462, 640, 18); label(`마지막 테스트 · ${G.stage+1}/3단계`, 10, 475, '#ffd23a'); label('목숨 ' + '●'.repeat(Math.max(0, G.lives)) + '○'.repeat(C.lives - Math.max(0, G.lives)), 630, 475, '#ff6a5a', 'right');
  if (!G.ready) { cx.fillStyle = 'rgba(0,0,0,0.78)'; cx.fillRect(0, 160, 640, 150); /* 준비 화면 */
    label(G.phase === 'boss' ? G.cardTxt : FIN_TITLE[G.stage], 320, 210, '#ffd23a', 'center', 24);
    label(G.retry && G.phase !== 'boss' ? `다시 시도 · 남은 목숨 ${G.lives}` : G.stage === 0 ? '마지막 테스트' : G.phase === 'boss' ? '사냥 종료 · 장비를 확인하세요' : `${G.stage}단계 통과`, 320, 242, '#ddd', 'center', 14);
    label(Math.floor(performance.now()/500) % 2 ? '클릭하면 시작합니다' : '', 320, 284, '#9dffb8', 'center', 15); return; }
  if (G.card > 0) { const a = Math.min(1, G.card/0.4); cx.fillStyle = `rgba(0,0,0,${0.7*a})`; cx.fillRect(0, 180, 640, 110);
    label(G.cardTxt && G.phase === 'boss' ? G.cardTxt : FIN_TITLE[G.stage], 320, 230, `rgba(255,210,58,${a})`, 'center', 24);
    label(G.retry && !(G.phase === 'boss') ? '다시 시도' : G.stage === 0 && !G.retry ? '마지막 테스트를 진행합니다' : '', 320, 262, `rgba(220,220,220,${a})`, 'center', 14); } }
function drawBoss(G){ const B = G.boss, p = G.pl, K = CONFIG.final.boss, PX = pixReady('hero_walk', 'hero_shoot', 'mob_walk'); cx.fillStyle = '#050807'; cx.fillRect(0, 0, 640, 480); cx.imageSmoothingEnabled = false;
  cx.save(); cx.translate(DX + (G.shake > 0 ? (rng()-0.5)*8 : 0), DY + (G.shake > 0 ? (rng()-0.5)*6 : 0)); if (PX) { cx.fillStyle = cx.createPattern(TILE.metal, 'repeat'); cx.fillRect(0, 0, DW, DH); } else grid(0, 0, DW, DH, '#16221c');
  for (const w of G.presses) { const s = K.pressSize, x = w.x - s/2, y = w.y - s/2; /* 압착 경고: 노란 줄무늬 → 프레스 */
    if (w.t < 0) continue; if (w.t < K.pressWarn) { const blink = Math.floor(w.t*(w.t > K.pressWarn - 0.6 ? 12 : 5)) % 2; cx.save(); cx.beginPath(); cx.rect(x, y, s, s); cx.clip();
      cx.fillStyle = blink ? 'rgba(255,200,0,0.55)' : 'rgba(255,200,0,0.3)'; cx.fillRect(x, y, s, s); cx.strokeStyle = 'rgba(20,20,20,0.7)'; cx.lineWidth = 5; for (let k = -s; k < s*2; k += 12) { cx.beginPath(); cx.moveTo(x + k, y); cx.lineTo(x + k - s, y + s); cx.stroke(); } cx.restore();
      cx.strokeStyle = '#ffc800'; cx.lineWidth = 2; cx.strokeRect(x + 1, y + 1, s - 2, s - 2); cx.fillStyle = 'rgba(255,200,0,0.25)'; cx.fillRect(x, y + s - 4, s*(w.t/K.pressWarn), 4); }
    else { const k = Math.min(1, (w.t - K.pressWarn)/0.08), a = 1 - Math.max(0, (w.t - K.pressWarn - 0.2)/0.25); cx.globalAlpha = Math.max(0, a);
      cx.fillStyle = '#1b1d20'; cx.fillRect(x - 3, y - 3 - (1-k)*60, s + 6, s + 6); cx.fillStyle = '#4a525b'; cx.fillRect(x, y - (1-k)*60, s, s - 6); cx.fillStyle = '#ffc800'; for (let j = 0; j < s; j += 10) cx.fillRect(x + j, y + s - 8 - (1-k)*60, 5, 4); cx.globalAlpha = 1; } }
  cx.fillStyle = 'rgba(255,40,30,0.08)'; cx.beginPath(); cx.arc(B.x, B.y, 70 + Math.sin(G.bt*3)*6, 0, 7); cx.fill();
  if (PX) { sprite(RIMG.hero_walk, Math.floor(G.bt*4) % 8, 0, B.x, B.y + 44, false, 1, 3.2, AI_TINT + (B.hitT > 0 ? ' brightness(1.5)' : '')); } else dot(B.x, B.y, B.r, B.hitT > 0 ? '#fff' : '#ff6a5a'); /* 거대한 붉은 '나' */
  for (const m of G.mobs) { if (PX) sprite(RIMG.mob_walk, Math.floor(G.bt*8 + m.x) % 8, rowOf([p.x-m.x, p.y-m.y]), m.x, m.y, m.hf > 0); else dot(m.x, m.y, 6, '#c44');
    cx.fillStyle = '#300'; cx.fillRect(m.x-7, m.y-30, 14, 2); cx.fillStyle = '#f66'; cx.fillRect(m.x-7, m.y-30, 14*m.hp/m.max, 2); }
  for (const b of G.bb) fireball(b.x, b.y, G.bt + b.x*0.01);
  for (const c of G.karts) { if (pixReady('kart')) { const i = ((Math.round((c.h - Math.PI/2)/(Math.PI/8)) % 16) + 16) % 16; cx.fillStyle = 'rgba(0,0,0,0.35)'; cx.beginPath(); cx.ellipse(c.x, c.y + 3, 13, 6, 0, 0, 7); cx.fill();
      cx.filter = 'hue-rotate(-90deg) saturate(1.6) brightness(1.2)'; cx.drawImage(RIMG.kart, i*28, 0, 28, 28, Math.round(c.x - 22), Math.round(c.y - 29), 44, 44); cx.filter = 'none'; sprite(RIMG.mob_walk, Math.floor(G.bt*10) % 8, rowOf([Math.cos(c.h), Math.sin(c.h)]), c.x, c.y - 6, false, 1, 0.75); } /* 카트를 탄 고블린 */
    else dot(c.x, c.y, 10, '#c84'); }
  for (const b of G.pb) { cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.fillStyle = '#2a6a3a'; cx.fillRect(-6, -2, 8, 4); cx.fillStyle = '#c8ffd8'; cx.fillRect(-2, -1, 4, 2); cx.restore(); }
  if (p.fx > 0) { cx.strokeStyle = `rgba(255,255,255,${p.fx/0.18})`; cx.lineWidth = 3; cx.beginPath(); cx.arc(p.x, p.y, 26, 0, 7); cx.stroke(); }
  if (G.mirror) { const M = G.mirror; cx.strokeStyle = 'rgba(190,90,255,0.8)'; cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(M.x, M.y + 9, 10, 4.5, 0, 0, 7); cx.stroke(); /* 거울 샘플: 3초 전의 나 */
    if (PX) sprite(RIMG.hero_shoot, Math.floor(p.runT*14) % 8, rowOf(p.face), M.x, M.y + 13, false, 0.75, 1.2, 'grayscale(1) sepia(1) hue-rotate(220deg) saturate(4) brightness(0.8)'); else dot(M.x, M.y, 8, '#a050ff'); }
  cx.strokeStyle = '#9dffb8'; cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(p.x, p.y + 9, 10, 4.5, 0, 0, 7); cx.stroke();
  if (PX) sprite(RIMG.hero_shoot, (p.dir[0] || p.dir[1]) ? Math.floor(p.runT*14) % 8 : 0, rowOf([B.x-p.x, B.y-p.y]), p.x, p.y + 13, p.hitT > 0, 1, 1.2); else dot(p.x, p.y, 8, '#9dffb8');
  cx.fillStyle = 'rgba(0,0,0,0.6)'; cx.beginPath(); cx.arc(p.x, p.y, 4, 0, 7); cx.fill(); cx.fillStyle = '#9dffb8'; cx.beginPath(); cx.arc(p.x, p.y, 3, 0, 7); cx.fill(); /* 판정 점 */
  cx.fillStyle = '#000a'; cx.fillRect(p.x - 13, p.y - 36, 26, 4); cx.fillStyle = p.hp/p.max < 0.3 ? '#ff4040' : '#5fe07a'; cx.fillRect(p.x - 12, p.y - 35, 24*Math.max(0, p.hp)/p.max, 2);
  cx.restore();
  /* 보스 체력바 · 공격 단계 · 남은 시간 */
  const ph = ['탄막 — 당신의 닷지 데이터', '예측 사격 — 당신의 데스매치 데이터', '소환 — 당신의 RPG 데이터', '돌진 — 당신의 레이스 데이터'][B.ph];
  if (G.halfFx > 0) { cx.fillStyle = `rgba(255,30,30,${0.25*Math.abs(Math.sin(G.halfFx*10))})`; cx.fillRect(0, 0, 640, 480); label('학습 완료 — 거울 샘플 · 압착 경고', 320, 240, '#ff6a5a', 'center', 22); }
  label('AI · LV 10 MASTER', 20, 22, '#ff6a5a'); cx.fillStyle = '#300'; cx.fillRect(20, 30, 600, 8); cx.fillStyle = '#ff6a5a'; cx.fillRect(20, 30, 600*Math.max(0, B.hp)/B.max, 8);
  label(ph, 20, 52, '#ffb0a0'); label(`장비 공 +${B.gAtk} · 방 +${B.gDef}`, 560, 52, '#d8a090', 'right'); drawGearWin(B, 572, 60); label(`${Math.max(0, K.time - G.bt).toFixed(1)}s`, 620, 52, '#aaa', 'right');
  label(`YOU · LV ${p.lv} · 공 ${Math.round(p.atk)} · 방 ${Math.round(p.def)}`, 20, 455, '#9dffb8'); drawGearWin(p, 560, 380); }

GAME_REG.final = { make: newFinal, step: stepFinal, draw: drawFinal, idle: '', intro: () => `${AIs} 마지막 테스트를 진행합니다.` };
