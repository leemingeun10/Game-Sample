/* SAMPLE — games/rpg (2026-12-08)
// =====================================================================
// RPG: 30초 사냥(칼은 자동으로 휘두름, WASD 이동) → 5초 자동 결투(일렬로 서서 서로 키운 캐릭터끼리)
//  - 맵 4구역: 좌상 머리 / 우상 상의 / 좌하 하의 / 우하 신발. 몬스터를 잡으면 그 구역 장비가 확률로 떨어짐(자동 장착, 더 좋을 때만)
//  - 머리·신발 = 공격력, 상의·하의 = 방어력. 드랍 확률과 등급 확률은 화면에 공개하지 않음
//  - AI 학습: 당신의 사냥 동선(0.5초 간격 위치)을 기록하고, 가장 많이 잡은 동선을 다음 판에 따라 함
// ===================================================================== */
const RPG_Z = [{ slot: 'head', name: '머리', stat: 'atk' }, { slot: 'top', name: '상의', stat: 'def' }, { slot: 'bottom', name: '하의', stat: 'def' }, { slot: 'shoes', name: '신발', stat: 'atk' }];
const RAR = [{ n: '일반', c: '#cfcfcf' }, { n: '고급', c: '#5fb0ff' }, { n: '희귀', c: '#c27bff' }, { n: '전설', c: '#ffb03a' }];
const ZCOL = ['#3a2a14', '#14283a', '#1c3a14', '#331438'];
const zoneOf = (x, y) => (x >= BW/2 ? 1 : 0) + (y >= BH/2 ? 2 : 0);
function rpgStats(A){ const C = CONFIG.rpg; let atk = C.base.atk + C.perLv.atk*(A.lv-1), def = C.perLv.def*(A.lv-1);
  for (const z of RPG_Z) { const it = A.gear[z.slot]; if (it) { if (z.stat === 'atk') atk += it.v; else def += it.v; } }
  return { atk, def, hp: C.base.hp + C.perLv.hp*(A.lv-1) }; }
function newRpg(){ const C = CONFIG.rpg, L = S.lib.rpg, AI = { lv: L.lv, ...C.levels[L.lv-1] }; if (TEST && TEST.nomimic) AI.mimic = 0;
  if (!L.routes) L.routes = [];
  const mk = () => ({ x: BW/2, y: BH/2, lv: 1, xp: 0, hp: 0, gear: {}, mobs: [], si: 0, spawnT: 0, swing: 0, fx: 0, dead: 0, kills: 0, dir: [0,0], face: [1,0], drops: [], parts: [], shake: 0, hurt: 0, newGear: {} });
  const G = { kind: 'rpg', phase: 'hunt', t: 0, you: mk(), ai: mk(), AI, sched: [], aiT: 0, routeT: 0, route: [], follow: null, newMoves: 0, mimicUses: 0, mimicId: 0, over: null, fight: null,
    dropRate: C.dropRate, xpMul: hk('xpup') ? hackOf('xpup').mul : 1,
    rarity: hk('rare') ? (r => [1 - (r[1]+r[2]+r[3])*hackOf('rare').mul, r[1]*hackOf('rare').mul, r[2]*hackOf('rare').mul, r[3]*hackOf('rare').mul])(C.rarity) : C.rarity };
  for (const A of [G.you, G.ai]) A.hp = rpgStats(A).hp;
  G.decor = []; for (let i = 0; i < 16; i++) G.decor.push({ x: 14 + rng()*(BW-28), y: 20 + rng()*(BH-28), k: Math.floor(rng()*DECOR.length) }); G.decor.sort((a, b) => a.y - b.y); /* 필드 소품 (양쪽 동일) */
  for (let i = 0; i < 600; i++) G.sched.push({ x: 12 + rng()*(BW-24), y: 12 + rng()*(BH-24) }); // 몬스터 출현 위치·순서는 양쪽 동일
  for (const A of [G.you, G.ai]) for (let i = 0; i < C.startMobs; i++) spawnMob(G, A);
  if (L.routes.length && rng() < AI.mimic) { G.follow = L.routes.reduce((a, b) => b.kills > a.kills ? b : a); G.mimicId = G.follow.id; G.mimicUses = 1; }
  return G; }
function spawnMob(G, A){ const C = CONFIG.rpg, p = G.sched[A.si++ % G.sched.length], hp = C.mob.hp*(1 + C.mob.grow*G.t/C.huntTime);
  A.mobs.push({ x: p.x, y: p.y, hp, max: hp, z: zoneOf(p.x, p.y), cd: 0 }); }
function rpgInput(G, dt){
  if (!BOT) { let x = (keys.arrowright||keys.d?1:0) - (keys.arrowleft||keys.a?1:0), y = (keys.arrowdown||keys.s?1:0) - (keys.arrowup||keys.w?1:0);
    if (touch && Math.hypot(touch.dx,touch.dy) > 12) { x = touch.dx; y = touch.dy; } const n = Math.hypot(x,y); return n ? [x/n, y/n] : [0,0]; }
  return TEST.botRpg(G, dt); }
function killMob(G, A, m, isAI){ const C = CONFIG.rpg; A.kills++; A.xp += isAI ? 1 : G.xpMul; /* 해킹: 경험치 증폭기 */
  while (A.xp >= C.xp.base + C.xp.step*(A.lv-1)) { A.xp -= C.xp.base + C.xp.step*(A.lv-1); A.lv++; A.hp += C.perLv.hp; A.drops.push({ x: A.x, y: A.y - 14, t: 1.0, txt: `LV ${A.lv}`, c: '#9dffb8' }); }
  if (rng() < (isAI ? C.dropRate : G.dropRate)) { let r = rng(), k = 0; const RW = isAI ? C.rarity : G.rarity; while (k < 3 && r > RW[k]) { r -= RW[k]; k++; } /* 해킹: 희귀도 조작기 */
    const z = RPG_Z[m.z], v = C.gearVal[k], cur = A.gear[z.slot];
    if (!cur || v > cur.v) { A.gear[z.slot] = { r: k, v }; A.newGear[z.slot] = 0.6; A.drops.push({ x: m.x, y: m.y, t: 1.3, txt: `${RAR[k].n} ${z.name}`, c: RAR[k].c }); if (!isAI) SFX.gear(k); } } }
function huntStep(G, A, dt, isAI){ const C = CONFIG.rpg;
  for (const d of A.drops) d.t -= dt; A.drops = A.drops.filter(d => d.t > 0);
  A.spawnT -= dt; if (A.spawnT <= 0) { A.spawnT = C.spawnEvery; if (A.mobs.length < C.maxMobs) spawnMob(G, A); }
  if (A.dead > 0) { A.dead -= dt; if (A.dead <= 0) { A.dead = 0; A.x = BW/2; A.y = BH/2; A.hp = rpgStats(A).hp; } return; }
  A.x = clamp(A.x + A.dir[0]*C.speed*dt, 7, BW-7); A.y = clamp(A.y + A.dir[1]*C.speed*dt, 7, BH-7);
  const st = rpgStats(A); A.swing -= dt; A.fx = Math.max(0, A.fx - dt);
  if (A.dir[0] || A.dir[1]) A.face = A.dir.slice();
  A.walk = (A.walk || 0) + (A.dir[0] || A.dir[1] ? dt : 0); A.atk = Math.max(0, (A.atk || 0) - dt);
  if (A.swing <= 0) { A.swing = C.swingEvery; A.fx = 0.18; A.atk = 0.3; let hit = 0;
    for (const m of A.mobs) { const dx = m.x-A.x, dy = m.y-A.y, d = Math.hypot(dx,dy) || 1; if (d < C.reach) { m.hp -= st.atk; m.hf = 0.12; m.x += dx/d*9; m.y += dy/d*9; hit++; /* 넉백 */
      A.drops.push({ x: m.x + (rng()-0.5)*6, y: m.y - 8, t: 0.55, txt: String(Math.round(st.atk)), c: '#fff', dmg: 1 }); } }
    if (!isAI) { if (hit) { SFX.hit(); A.shake = 0.08; } else SFX.slash(); } }
  A.shake = Math.max(0, A.shake - dt); A.hurt = Math.max(0, A.hurt - dt);
  for (const q of A.parts) { q.x += q.vx*dt; q.y += q.vy*dt; q.vx *= 0.9; q.vy *= 0.9; q.t -= dt; } A.parts = A.parts.filter(q => q.t > 0);
  for (const k in A.newGear) { A.newGear[k] -= dt; if (A.newGear[k] <= 0) delete A.newGear[k]; }
  for (const m of A.mobs) m.hf = Math.max(0, (m.hf||0) - dt);
  for (let i = 0; i < A.mobs.length; i++) for (let j = i + 1; j < A.mobs.length; j++) { const a = A.mobs[i], b = A.mobs[j], dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx, dy) || 0.01; if (d < 14) { const f = (14 - d)/2; a.x -= dx/d*f; a.y -= dy/d*f; b.x += dx/d*f; b.y += dy/d*f; } } /* 몬스터끼리 뭉치지 않게 */
  for (let i = A.mobs.length-1; i >= 0; i--) { const m = A.mobs[i];
    if (m.hp <= 0) { A.mobs.splice(i, 1); for (let j = 0; j < 7; j++) { const a = rng()*7, v = 60 + rng()*90; A.parts.push({ x: m.x, y: m.y, vx: Math.cos(a)*v, vy: Math.sin(a)*v, t: 0.35 }); } if (!isAI) SFX.kill(); killMob(G, A, m, isAI); continue; } /* 처치 파편 */
    const dx = A.x-m.x, dy = A.y-m.y, d = Math.hypot(dx,dy) || 1;
    if (d < C.mob.aggro && d > 10) { m.x += dx/d*C.mob.speed*dt; m.y += dy/d*C.mob.speed*dt; }
    m.cd -= dt; if (d < 13 && m.cd <= 0) { m.cd = C.mob.hitEvery; A.hp -= C.mob.dmg*30/(30 + st.def); A.hurt = 0.15; if (A.hp <= 0) { A.hp = 0; A.dead = C.respawn; A.drops.push({ x: A.x, y: A.y - 12, t: 1.2, txt: '쓰러짐', c: '#ff6a5a' }); } } } }
function aiHunt(G, dt){ const A = G.ai, AI = G.AI, C = CONFIG.rpg; G.aiT -= dt; if (G.aiT > 0) return; G.aiT = AI.decide; G.blunder = false;
  if (rng() < AI.mistake) { G.blunder = true; const a = rng()*7; A.dir = [Math.cos(a), Math.sin(a)]; return; }
  if (G.follow) { const p = G.follow.pts[Math.min(G.follow.pts.length-1, Math.floor(G.t/0.5))], dx = p[0]-A.x, dy = p[1]-A.y, d = Math.hypot(dx,dy); /* 당신의 동선 재현 */
    if (d > 18) { A.dir = [dx/d, dy/d]; return; } }
  let best = null, bs = 1e9; /* 가장 가까운 몬스터 (높은 LV일수록 아직 비어 있는 장비 구역을 선호) */
  for (const m of A.mobs) { const d = Math.hypot(m.x-A.x, m.y-A.y), z = RPG_Z[m.z], cur = A.gear[z.slot], s = d - AI.gearSense*(cur ? 10 - cur.r*3 : 40) - (AI.cluster||0)*18*A.mobs.filter(o => Math.hypot(o.x-m.x, o.y-m.y) < C.reach).length; if (s < bs) { bs = s; best = m; } } /* cluster: 여러 마리를 한 번에 베는 자리 */
  if (!best) { A.dir = [0,0]; return; } const dx = best.x-A.x, dy = best.y-A.y, d = Math.hypot(dx,dy) || 1; A.dir = d > C.reach*0.6 ? [dx/d, dy/d] : [0,0]; }
function startFight(G){ const C = CONFIG.rpg, f = A => { const s = rpgStats(A); return { hp: s.hp, max: s.hp, atk: s.atk, def: s.def, lv: A.lv, cd: 0, hit: 0 }; };
  G.phase = 'fight'; G.ft = 0; G.fight = { a: f(G.you), b: f(G.ai), nums: [] }; 
  const L = S.lib.rpg; L.routes.push({ id: ++L.id, pts: G.route, kills: G.you.kills, g: S.g }); if (L.routes.length > CONFIG.rpg.routeMax) L.routes.shift(); G.newMoves = 1; } // 동선 기록
function stepRpg(G, dt){ const C = CONFIG.rpg; G.t += dt;
  if (G.phase === 'hunt') {
    G.you.dir = rpgInput(G, dt); G.routeT -= dt; if (G.routeT <= 0) { G.routeT = 0.5; G.route.push([Math.round(G.you.x), Math.round(G.you.y)]); }
    aiHunt(G, dt); huntStep(G, G.you, dt, false); huntStep(G, G.ai, dt, true);
    if (G.t >= C.huntTime) startFight(G); return; }
  const F = G.fight; G.ft += dt; for (const n of F.nums) n.t -= dt; F.nums = F.nums.filter(n => n.t > 0);
  if (G.ft < C.fightTime && F.a.hp > 0 && F.b.hp > 0) for (const [me, foe, side] of [[F.a, F.b, 0], [F.b, F.a, 1]]) { me.cd -= dt; me.hit = Math.max(0, me.hit - dt);
    if (me.cd <= 0) { me.cd = C.fightEvery; const dmg = me.atk*30/(30 + foe.def); me.dealt = (me.dealt || 0) + dmg; foe.hp = Math.max(0, foe.hp - dmg); me.hit = 0.15; me.atkT = 0.4; foe.flash = 0.14; foe.kb = 0.18; G.fshake = 0.1; F.nums.push({ side: 1-side, v: Math.round(dmg), t: 0.6 }); SFX.hit(); } }
  G.fshake = Math.max(0, (G.fshake||0) - dt); for (const P of [F.a, F.b]) { P.flash = Math.max(0, (P.flash||0) - dt); P.atkT = Math.max(0, (P.atkT||0) - dt); P.kb = Math.max(0, (P.kb||0) - dt); if (P.hp <= 0) P.down = Math.min(1, (P.down||0) + dt*2.5); P.idle = (P.idle||0) + dt; }
  const done = F.a.hp <= 0 || F.b.hp <= 0 || G.ft >= C.fightTime;
  if (done && !G.fdone) { G.fdone = G.ft; SFX.blip(); }
  if (G.fdone !== undefined && G.ft - G.fdone > 1.2) { const ra = F.a.hp/F.a.max, rb = F.b.hp/F.b.max; G.over = rpgFightWin(F) ? 'win' : 'lose'; } } // 남은 체력 비율이 같으면 AI 승
const RCOL = ['#bdbdbd', '#4aa8ff', '#b46bff', '#ffae2a']; /* 장비 등급 색: 일반 회색 / 고급 파랑 / 희귀 보라 / 전설 주황 */
function gearIcon(slot, x, y, col){ cx.fillStyle = col; cx.strokeStyle = col; cx.lineWidth = 2; cx.beginPath();
  if (slot === 'head') { cx.arc(x, y + 2, 7, Math.PI, 0); cx.fill(); cx.fillRect(x - 9, y + 1, 18, 3); }
  else if (slot === 'top') { cx.moveTo(x-8, y-5); cx.lineTo(x-3, y-7); cx.lineTo(x+3, y-7); cx.lineTo(x+8, y-5); cx.lineTo(x+6, y-1); cx.lineTo(x+4, y-2); cx.lineTo(x+4, y+7); cx.lineTo(x-4, y+7); cx.lineTo(x-4, y-2); cx.lineTo(x-6, y-1); cx.closePath(); cx.fill(); }
  else if (slot === 'bottom') { cx.fillRect(x-6, y-7, 12, 4); cx.fillRect(x-6, y-3, 5, 10); cx.fillRect(x+1, y-3, 5, 10); }
  else { cx.fillRect(x-3, y-7, 5, 9); cx.fillRect(x-3, y+1, 10, 5); } }
function drawGearWin(A, x, y){ /* 오른쪽 위 반투명 장비창: 2×2 칸, 비어 있으면 회색 윤곽, 끼워지면 등급 색으로 반짝 */
  cx.fillStyle = 'rgba(0,0,0,0.45)'; cx.fillRect(x, y, 66, 66); cx.strokeStyle = 'rgba(255,255,255,0.15)'; cx.lineWidth = 1; cx.strokeRect(x + 0.5, y + 0.5, 65, 65);
  RPG_Z.forEach((z, k) => { const sx = x + 3 + (k%2)*32, sy = y + 3 + (k>1?1:0)*32, it = A.gear[z.slot], ng = A.newGear[z.slot] || 0;
    cx.fillStyle = it ? RCOL[it.r] + '33' : 'rgba(255,255,255,0.04)'; cx.fillRect(sx, sy, 28, 28);
    cx.strokeStyle = it ? RCOL[it.r] : 'rgba(255,255,255,0.18)'; cx.lineWidth = it && it.r === 3 ? 2 : 1; cx.strokeRect(sx + 0.5, sy + 0.5, 27, 27);
    cx.save(); const sc = 1 + ng*0.8; cx.translate(sx + 14, sy + 14); cx.scale(sc, sc); gearIcon(z.slot, 0, 0, it ? RCOL[it.r] : 'rgba(255,255,255,0.18)'); cx.restore();
    if (ng > 0) { cx.fillStyle = `rgba(255,255,255,${ng})`; cx.fillRect(sx, sy, 28, 28); } }); }
/* 결투 판정 (2026-12-09): 한쪽만 쓰러지면 쓰러진 쪽 패배. 둘 다 같은 순간 쓰러지면 상대 체력을 넘겨 더 많이 들어간 피해(오버킬)가 큰 쪽 승리. 둘 다 버티면 남은 체력 비율. 같으면 AI 승 */
function rpgFightWin(F){ const a = F.a, b = F.b;
  if (a.hp <= 0 && b.hp <= 0) return ((a.dealt || 0) - b.max) > ((b.dealt || 0) - a.max);
  if (a.hp <= 0) return false; if (b.hp <= 0) return true; return a.hp/a.max > b.hp/b.max; }
function drawRpg(G){ const C = CONFIG.rpg; cx.fillStyle = '#050807'; cx.fillRect(0,0,640,480);
  if (G.phase === 'fight') return drawFight(G);
  [[G.you, 'YOU' + hackTag('rpg'), '#9dffb8'], [G.ai, `AI LV ${G.AI.lv}${G.AI.lv>=10?' MASTER':''}`, '#ff6a5a']].forEach(([A, name, col], i) => {
    const [ox, oy] = BOX[i], sh = A.shake > 0 ? (rng()-0.5)*4 : 0; cx.save(); cx.translate(ox + sh, oy + sh);
    const SP = pixReady('hero_walk','hero_atk','mob_walk','ground','decor'); cx.imageSmoothingEnabled = false;
    if (SP) { cx.fillStyle = cx.createPattern(RIMG.ground, 'repeat'); cx.fillRect(0, 0, BW, BH); }
    RPG_Z.forEach((z, k) => { const x = (k%2)*BW/2, y = (k>1?1:0)*BH/2; cx.globalAlpha = SP ? 0.22 : 1; cx.fillStyle = ZCOL[k]; cx.fillRect(x, y, BW/2, BH/2); cx.globalAlpha = 1; gearIcon(z.slot, x + BW/4, y + BH/4, SP ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.05)'); });
    if (SP) { cx.fillStyle = 'rgba(0,0,0,0.25)'; cx.fillRect(BW/2 - 1, 0, 2, BH); cx.fillRect(0, BH/2 - 1, BW, 2); for (const d of G.decor) { const r = DECOR[d.k]; cx.drawImage(RIMG.decor, r[0], r[1], r[2], r[3], Math.round(d.x - r[2]/2), Math.round(d.y - r[3]), r[2], r[3]); } }
    cx.beginPath(); cx.rect(0, 0, BW, BH); cx.clip();
    if (SP) { const ents = A.mobs.map(m => ({ m, y: m.y })).concat([{ me: 1, y: A.y }]).sort((a, b) => a.y - b.y);
      for (const e of ents) { if (e.me) continue; const m = e.m, f = [A.x - m.x, A.y - m.y]; cx.fillStyle = 'rgba(0,0,0,0.3)'; cx.beginPath(); cx.ellipse(m.x, m.y + 2, 7, 3, 0, 0, 7); cx.fill();
        sprite(RIMG.mob_walk, Math.floor((G.t*8 + m.x) % 8), rowOf(f), m.x, m.y, m.hf > 0); if (m.hp < m.max) { cx.fillStyle = '#300'; cx.fillRect(m.x-7, m.y-30, 14, 2); cx.fillStyle = '#f66'; cx.fillRect(m.x-7, m.y-30, 14*m.hp/m.max, 2); } } }
    for (const m of (SP ? [] : A.mobs)) { const s = 5 + (m.hf > 0 ? 1 : 0); cx.fillStyle = m.hf > 0 ? '#fff' : '#c44'; cx.fillRect(m.x-s, m.y-s, s*2, s*2); cx.fillStyle = '#000'; cx.fillRect(m.x-3, m.y-2, 2, 2); cx.fillRect(m.x+1, m.y-2, 2, 2);
      if (m.hp < m.max) { cx.fillStyle = '#300'; cx.fillRect(m.x-6, m.y-10, 12, 2); cx.fillStyle = '#f66'; cx.fillRect(m.x-6, m.y-10, 12*m.hp/m.max, 2); } }
    for (const q of A.parts) { cx.fillStyle = `rgba(255,120,100,${q.t/0.35})`; cx.fillRect(q.x-1.5, q.y-1.5, 3, 3); }
    if (A.fx > 0 && !A.dead) { const a0 = Math.atan2(A.face[1], A.face[0]), p = 1 - A.fx/0.18; /* 칼 궤적: 바라보는 방향으로 휘두르는 호 */
      cx.strokeStyle = `rgba(255,255,255,${0.9*(1-p)})`; cx.lineWidth = 5; cx.beginPath(); cx.arc(A.x, A.y, C.reach - 4, a0 - 2.2 + p*1.2, a0 - 2.2 + p*1.2 + 2.6 + p*1.6); cx.stroke();
      cx.strokeStyle = `rgba(255,255,255,${0.25*(1-p)})`; cx.lineWidth = 1; cx.beginPath(); cx.arc(A.x, A.y, C.reach, 0, 7); cx.stroke(); }
    if (SP) { cx.strokeStyle = col; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(A.x, A.y + 2, 9, 4, 0, 0, 7); cx.stroke(); /* 발밑 고리: 내 색 / AI 색 */
      const row = rowOf(A.face); const tn = i ? AI_TINT : null; if (A.atk > 0) sprite(RIMG.hero_atk, Math.min(5, 1 + Math.floor((0.3 - A.atk)/0.3*4)), row, A.x, A.y, A.hurt > 0, A.dead > 0 ? 0.35 : 1, 1, tn);
      else sprite(RIMG.hero_walk, A.dir[0] || A.dir[1] ? Math.floor(A.walk*10) % 8 : 0, row, A.x, A.y, A.hurt > 0, A.dead > 0 ? 0.35 : 1, 1, tn); }
    else dot(A.x, A.y, 7, A.dead > 0 ? '#555' : A.hurt > 0 ? '#ff4040' : col);
    if (!A.dead && !SP) { const sw = Math.atan2(A.face[1], A.face[0]); cx.strokeStyle = '#ddd'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(A.x + Math.cos(sw)*7, A.y + Math.sin(sw)*7); cx.lineTo(A.x + Math.cos(sw)*14, A.y + Math.sin(sw)*14); cx.stroke(); }
    const st = rpgStats(A); const hy = SP ? A.y - 34 : A.y - 16; cx.fillStyle = '#000a'; cx.fillRect(A.x - 11, hy, 22, 4); cx.fillStyle = A.hp/st.hp < 0.3 ? '#ff4040' : '#5fe07a'; cx.fillRect(A.x - 10, hy + 1, 20*A.hp/st.hp, 2); /* 캐릭터 위 작은 체력바 */
    label(`${A.lv}`, A.x - 14, hy + 4, '#ffffffaa', 'right');
    for (const d of A.drops) label(d.txt, d.x, d.y - (d.dmg ? (0.55 - d.t)*22 : (1.3 - d.t)*14), d.c, 'center', d.dmg ? 11 : 12);
    drawGearWin(A, BW - 70, 4);
    cx.restore(); label(name, ox, oy-10, col);
    label(`LV ${A.lv}  공 ${Math.round(st.atk)}  방 ${Math.round(st.def)}`, ox + BW, oy - 10, '#ccc', 'right');
    cx.fillStyle = '#123'; cx.fillRect(ox, oy + BH + 3, BW, 3); cx.fillStyle = '#7fd4ff'; cx.fillRect(ox, oy + BH + 3, BW*A.xp/(C.xp.base + C.xp.step*(A.lv-1)), 3); }); /* 경험치 바 */
  header(G, G.blunder ? 'AI: ...?' : G.mimicId ? `당신의 동선 #${G.mimicId} 재현` : `사냥 ${Math.max(0, C.huntTime - G.t).toFixed(1)}s`, G.blunder ? '#888' : G.mimicId ? '#ffd23a' : '#ff6a5a', S.lib.rpg.id); }
function drawFight(G){ const F = G.fight, C = CONFIG.rpg, SP = pixReady('hero_walk','hero_atk','mob_walk','ground','decor'); cx.imageSmoothingEnabled = false; cx.save(); if (G.fshake > 0) cx.translate((rng()-0.5)*8, (rng()-0.5)*6);
  /* 결투장: 필드 바닥 띠 + 위아래 어둡게 */
  if (SP) { cx.fillStyle = cx.createPattern(RIMG.ground, 'repeat'); cx.fillRect(0, 150, 640, 230); const gr = cx.createLinearGradient(0, 150, 0, 380); gr.addColorStop(0, 'rgba(5,8,7,1)'); gr.addColorStop(0.25, 'rgba(5,8,7,0)'); gr.addColorStop(0.75, 'rgba(5,8,7,0)'); gr.addColorStop(1, 'rgba(5,8,7,1)'); cx.fillStyle = gr; cx.fillRect(0, 150, 640, 230);
    for (const [k, x, y] of [[0, 90, 250], [4, 560, 270], [8, 150, 350], [11, 500, 345]]) { const r = DECOR[k]; cx.drawImage(RIMG.decor, r[0], r[1], r[2], r[3], x, y, r[2]*2, r[3]*2); } }
  else { cx.strokeStyle = '#333'; cx.beginPath(); cx.moveTo(60, 320); cx.lineTo(580, 320); cx.stroke(); }
  label('자동 결투', 320, 62, '#ddd', 'center', 16); label(`${Math.max(0, C.fightTime - G.ft).toFixed(1)}s`, 320, 84, '#999', 'center');
  const FX = [250, 390], FY = 320;
  [[F.a, 0, '#9dffb8', 'YOU', null], [F.b, 1, '#ff6a5a', 'AI', AI_TINT]].forEach(([P, i, col, nm, tn]) => {
    const dirX = i ? -1 : 1, lunge = P.atkT > 0 ? Math.sin((0.4 - P.atkT)/0.4*Math.PI)*28 : 0, kb = P.kb > 0 ? P.kb/0.18*14 : 0, x = FX[i] + dirX*(lunge - kb);
    cx.fillStyle = 'rgba(0,0,0,0.35)'; cx.beginPath(); cx.ellipse(x, FY + 6, 30, 9, 0, 0, 7); cx.fill(); cx.strokeStyle = col; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(x, FY + 6, 28, 8, 0, 0, 7); cx.stroke();
    if (SP) { const row = i ? 2 : 1, k = 3; cx.save(); if (P.down) { cx.translate(x, FY); cx.rotate(dirX*-P.down*1.3); cx.translate(-x, -FY); }
      if (P.atkT > 0) sprite(RIMG.hero_atk, Math.min(5, Math.floor((0.4 - P.atkT)/0.4*6)), row, x, FY, P.flash > 0, P.down ? 1 - P.down*0.5 : 1, k, tn);
      else sprite(RIMG.hero_walk, P.hp > 0 ? Math.floor(P.idle*6) % 8 : 0, row, x, FY, P.flash > 0, P.down ? 1 - P.down*0.5 : 1, k, tn);
      cx.restore();
      if (P.atkT > 0.15 && P.atkT < 0.3) { cx.strokeStyle = 'rgba(255,255,255,0.85)'; cx.lineWidth = 6; cx.beginPath(); cx.arc(x + dirX*30, FY - 50, 46, i ? Math.PI*0.6 : -Math.PI*0.6, i ? Math.PI*1.4 : Math.PI*0.4, !!i); cx.stroke(); } } /* 베기 궤적 */
    else dot(x, FY - 20, 18, P.hp <= 0 ? '#555' : P.flash > 0 ? '#fff' : col);
    const hy = FY - 128; label(`${nm} · LV ${P.lv}`, FX[i], hy - 14, col, 'center'); /* 머리 위 이름·체력 */
    cx.fillStyle = '#000b'; cx.fillRect(FX[i] - 52, hy - 4, 104, 10); cx.fillStyle = P.hp/P.max < 0.3 ? '#ff4040' : col; cx.fillRect(FX[i] - 51, hy - 3, 102*P.hp/P.max, 8);
    label(`${Math.ceil(P.hp)} / ${Math.round(P.max)}`, FX[i], hy + 20, '#ccc', 'center'); label(`공 ${Math.round(P.atk)}  방 ${Math.round(P.def)}`, FX[i] + (i ? 120 : -120), FY - 40, '#aaa', 'center'); });
  for (const n of F.nums) { const x = n.side ? FX[1] : FX[0], y = FY - 50 - (0.6 - n.t)*45; label(`-${n.v}`, x + 1, y + 1, '#000', 'center', 24); label(`-${n.v}`, x, y, '#ffd23a', 'center', 24); }
  if (G.fdone !== undefined) { const w = rpgFightWin(F); label(w ? 'WIN' : 'LOSE', 321, 133, '#000', 'center', 34); label(w ? 'WIN' : 'LOSE', 320, 132, w ? '#9dffb8' : '#ff6a5a', 'center', 34); }
  cx.restore(); [[G.you, 120], [G.ai, 520]].forEach(([A, x]) => drawGearWin(A, x - 33, 392)); header(G, '', '#ff6a5a', S.lib.rpg.id); }

GAME_REG.rpg = { make: newRpg, step: stepRpg, draw: drawRpg, idle: '30초 사냥으로 키운 캐릭터끼리 5초 결투',
  intro: () => `${AIs} 대전 ${S.g+1} · RPG. 30초 동안 사냥해 성장하십시오. 이후 AI가 키운 개체와 결투합니다.` };
