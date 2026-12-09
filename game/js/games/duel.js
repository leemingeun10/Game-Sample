/* SAMPLE — games/duel */
// =====================================================================
// 탑다운 데스매치
// =====================================================================
const DX = 20, DY = 56, DW = 600, DH = 404;
let duelWalls = []; // 현재 판의 엄폐물
function rectHitCircle(w, x, y, r){ const cx_ = clamp(x, w[0], w[0]+w[2]), cy_ = clamp(y, w[1], w[1]+w[3]); return Math.hypot(x-cx_, y-cy_) < r; }
function segHitsRect(x1,y1,x2,y2,w){ // 선분-사각형 교차 (시야·사격 판정)
  const steps = Math.ceil(Math.hypot(x2-x1,y2-y1)/6);
  for (let i=1;i<steps;i++) { const t = i/steps, x = x1+(x2-x1)*t, y = y1+(y2-y1)*t; if (x>w[0]&&x<w[0]+w[2]&&y>w[1]&&y<w[1]+w[3]) return true; } return false; }
function los(a, b){ return !duelWalls.some(w => segHitsRect(a.x,a.y,b.x,b.y,w)); }
function moveDuel(A, dir, dt){ const C = CONFIG.duel;
  for (const [ax, ay] of [[dir[0],0],[0,dir[1]]]) { // 축별 이동 → 벽에 막히면 미끄러짐
    const nx = clamp(A.x + ax*C.speed*dt, C.r, DW-C.r), ny = clamp(A.y + ay*C.speed*dt, C.r, DH-C.r);
    if (!duelWalls.some(w => rectHitCircle(w, nx, ny, C.r))) { A.x = nx; A.y = ny; } }
  A.vx = dir[0]*C.speed; A.vy = dir[1]*C.speed; }
function wallPush(p){ let fx = 0, fy = 0; const m = 40;
  if (p.x<m) fx += (m-p.x)/m; if (p.x>DW-m) fx -= (p.x-DW+m)/m; if (p.y<m) fy += (m-p.y)/m; if (p.y>DH-m) fy -= (p.y-DH+m)/m;
  for (const w of duelWalls) { const cx_ = clamp(p.x, w[0], w[0]+w[2]), cy_ = clamp(p.y, w[1], w[1]+w[3]), d = Math.hypot(p.x-cx_, p.y-cy_);
    if (d < 30 && d > 0) { fx += (p.x-cx_)/d*(30-d)/30; fy += (p.y-cy_)/d*(30-d)/30; } }
  return [fx, fy]; }
// 회피 두뇌: 나를 향해 오는 탄을 반응 지연을 두고 보고, 탄 진행 방향의 옆으로 피함
function duelThreat(p, bullets, reaction, habit){
  let fx = 0, fy = 0, threat = false;
  for (const b of bullets) { const bx = b.x-b.vx*reaction, by = b.y-b.vy*reaction, rx = p.x-bx, ry = p.y-by, d = Math.hypot(rx,ry);
    if (d > 140 || rx*b.vx + ry*b.vy <= 0) continue;
    const sp = Math.hypot(b.vx,b.vy), px = -b.vy/sp, py = b.vx/sp, along = (rx*b.vx+ry*b.vy)/sp, perp = rx*px+ry*py;
    if (Math.abs(perp) > 40) continue; threat = true;
    let side = perp >= 0 ? 1 : -1; if (habit) side = (px*habit[0]+py*habit[1]) >= 0 ? 1 : -1;
    const w = 1/(along*along*0.02 + 1); fx += px*side*w; fy += py*side*w; }
  return threat ? [fx, fy] : null; }
function steer(p, foe, range, strafeSign, t){ // 위협이 없을 때: 선호 거리 유지 + 옆걸음, 시야가 막히면 다가감
  const dx = foe.x-p.x, dy = foe.y-p.y, d = Math.hypot(dx,dy)||1, ux = dx/d, uy = dy/d; let fx = 0, fy = 0;
  if (!los(p, foe)) { fx += ux; fy += uy; fx += -uy*strafeSign*0.8; fy += ux*strafeSign*0.8; }
  else { if (d > range[1]) { fx += ux; fy += uy; } else if (d < range[0]) { fx -= ux; fy -= uy; } fx += -uy*strafeSign; fy += ux*strafeSign; }
  return [fx, fy]; }
function norm(v){ const n = Math.hypot(v[0],v[1]); return n > 1e-6 ? [v[0]/n, v[1]/n] : [0,0]; }
function planDuel(p, bullets, foe, reaction, look, range){ // 9방향을 look초 시뮬레이션 + 선호 거리
  const C = CONFIG.duel; let best = [0,0], bs = -1e9;
  for (const d of PLAN_DIRS) { let x = p.x, y = p.y, minD = 1e9, blocked = false;
    for (let t = 0.03; t <= look; t += 0.03) { const nx = clamp(x + d[0]*C.speed*0.03, C.r, DW-C.r), ny = clamp(y + d[1]*C.speed*0.03, C.r, DH-C.r);
      if (!duelWalls.some(w => rectHitCircle(w, nx, ny, C.r))) { x = nx; y = ny; } else blocked = true;
      for (const b of bullets) { const dd = Math.hypot(b.x + b.vx*(t-reaction) - x, b.y + b.vy*(t-reaction) - y); if (dd < minD) minD = dd; } }
    const fd = Math.hypot(foe.x-x, foe.y-y), rangePen = fd < range[0] ? (range[0]-fd)*0.05 : fd > range[1] ? (fd-range[1])*0.05 : 0;
    const sc = Math.min(minD, 40) - rangePen - (blocked ? 3 : 0) + (los({x,y}, foe) ? 1 : 0);
    if (sc > bs) { bs = sc; best = d; } }
  return best; }
function fire(G, from, to, noiseDeg){ /* to: 조준 지점 {x,y} */ const C = CONFIG.duel, a = Math.atan2(to.y-from.y, to.x-from.x) + (noiseDeg ? gauss()*noiseDeg*Math.PI/180 : 0), sp = C.bulletSpeed*(G.sudden ? C.suddenDeath.bulletMul : 1);
  G.bullets.push({ x: from.x + Math.cos(a)*(C.r+4), y: from.y + Math.sin(a)*(C.r+4), vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, own: from === G.you ? 'you' : 'ai' }); from.cd = C.cooldown; from.flash = 0.06; }
function newDuel(){
  const C = CONFIG.duel, L = S.lib.duel, AI = { lv: L.lv, ...C.levels[L.lv-1] }; if (TEST && TEST.nomimic) AI.mimic = 0;
  duelWalls = C.maps[C.mapByLevel[L.lv-1]];
  const mk = (x) => ({ x, y: DH/2, vx:0, vy:0, hp: C.hp, cd: 0.5, dir:[0,0], flash:0, hitT:0, strafe: rng()<0.5?1:-1, strafeT: 1 });
  const G_ = { kind:'duel', you: mk(80), ai: mk(DW-80), bullets: [], shakeT: 0, hurtT: 0, sparks: [], t:0, AI, aiT:0, aiWait:0, mimicId:0, mimicT:0, newMoves:0, mimicUses:0, blunder:false, sudden:false, over:null, botT:0 };
  if (hk('weaken')) G_.ai.hp = hackOf('weaken').hp; // 해킹: 체력 해킹
  return G_;
}
function duelPlayerInput(G, dt){
  const p = G.you, foe = G.ai;
  if (!BOT) { let x = (keys.arrowright||keys.d?1:0) - (keys.arrowleft||keys.a?1:0), y = (keys.arrowdown||keys.s?1:0) - (keys.arrowup||keys.w?1:0);
    if (touch && Math.hypot(touch.dx,touch.dy) > 12) { x = touch.dx; y = touch.dy; }
    return { dir: norm([x,y]), shoot: true, aim: { x: foe.x, y: foe.y } }; } /* 2026-12-09 자동 사격: WASD 이동만, 쿨타임마다 상대를 향해 계속 발사 (최종 테스트에서 게임을 합치기 위해) */ // 사격: 좌클릭 누르고 있기(커서 방향) / 폰: 터치 중 자동 조준 사격
  return TEST.botDuel(G, dt);
}
function watchDuel(G, A, dir, dt){ Mimic.watch(S.lib.duel, CONFIG.duel, G, A, G.bullets.filter(b => b.own === 'ai'), dir, dt, 0.03); }
function findDuelMove(G, A){ const C = CONFIG.duel, R = C.r + C.bulletR + C.safeDist;
  return Mimic.find(S.lib.duel, C, G, A, G.bullets.filter(b => b.own === 'you'), 140, dir => {
    for (let t = 0.05; t <= C.moveHold + 0.1; t += 0.05) { const px = A.x + dir[0]*C.speed*Math.min(t, C.moveHold), py = A.y + dir[1]*C.speed*Math.min(t, C.moveHold);
      if (px < C.r || px > DW-C.r || py < C.r || py > DH-C.r || duelWalls.some(w => rectHitCircle(w, px, py, C.r))) return false;
      for (const b of G.bullets) if (b.own === 'you' && Math.hypot(b.x + b.vx*t - px, b.y + b.vy*t - py) < R) return false; }
    return true; }); }
function stepDuel(G, dt){
  const C = CONFIG.duel, you = G.you, ai = G.ai; G.t += dt;
  if (!G.sudden && G.t >= C.maxTime) { G.sudden = true; you.hp = Math.min(you.hp, 1); ai.hp = Math.min(ai.hp, 1); }
  for (const A of [you, ai]) { A.cd -= dt; A.flash = Math.max(0, A.flash - dt); A.hitT = Math.max(0, A.hitT - dt); }
  // 플레이어
  const inp = duelPlayerInput(G, dt); moveDuel(you, inp.dir, dt); watchDuel(G, you, inp.dir, dt);
  G.aim = inp.aim; if (inp.shoot && you.cd <= 0) fire(G, you, inp.aim, 0); // 좌클릭이면 시야·거리와 상관없이 발사
  // AI
  G.aiT -= dt; G.mimicT -= dt; if (G.mimicT <= 0) G.mimicId = 0;
  if (G.aiT <= 0) { G.aiT = G.AI.decide; G.blunder = false; ai.strafeT -= G.AI.decide; if (ai.strafeT <= 0) { ai.strafe *= -1; ai.strafeT = 0.7 + rng()*1.3; }
    const incoming = G.bullets.filter(b => b.own === 'you');
    if (rng() < G.AI.mistake) { G.blunder = true; const a = rng()*7; ai.dir = rng() < 0.4 ? [0,0] : [Math.cos(a), Math.sin(a)]; G.aiT = G.AI.decide*2; }
    else { const m = rng() < G.AI.mimic ? findDuelMove(G, ai) : null;
      let algo; if (G.AI.look) algo = planDuel(ai, incoming, you, G.AI.reaction, G.AI.look, G.AI.range);
      else { const th = duelThreat(ai, incoming, G.AI.reaction, null), wp = wallPush(ai), base = th ? [th[0]*3, th[1]*3] : steer(ai, you, G.AI.range, ai.strafe); algo = norm([base[0]+wp[0]*1.5, base[1]+wp[1]*1.5]); }
      if (m && (m.dir[0]*algo[0] + m.dir[1]*algo[1] > C.agreeMin || (!algo[0] && !algo[1]))) { ai.dir = m.dir; G.mimicId = m.id; G.mimicT = 0.45; G.mimicUses++; }
      else ai.dir = algo; } }
  moveDuel(ai, ai.dir, dt);
  if (ai.cd <= 0 && los(ai, you)) { // 사격: patience만큼 '피하기 어려운 순간'(상대가 멈추거나 나에게서 곧장 멀어지거나 다가올 때)을 기다림
    const dx = you.x-ai.x, dy = you.y-ai.y, d = Math.hypot(dx,dy)||1, perpV = Math.abs((-dy*you.vx + dx*you.vy)/d);
    G.aiWait += dt; const good = perpV < 50 || G.aiWait > 1.2;
    const tt = d/C.bulletSpeed*G.AI.lead, tgt = { x: you.x + you.vx*tt, y: you.y + you.vy*tt }; // lead: 예측 사격 비율
    if (!(rng() < G.AI.patience) || good) { fire(G, ai, tgt, G.AI.aimNoise); G.aiWait = 0; } }
  // 탄 이동·충돌
  if (hk('homing')) for (const b of G.bullets) if (b.own === 'you') { const want = Math.atan2(ai.y-b.y, ai.x-b.x), cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); let d = Math.atan2(Math.sin(want-cur), Math.cos(want-cur)); d = clamp(d, -hackOf('homing').turn*dt, hackOf('homing').turn*dt); b.vx = Math.cos(cur+d)*sp; b.vy = Math.sin(cur+d)*sp; } // 해킹: 유도 칩
  for (const b of G.bullets) { b.x += b.vx*dt; b.y += b.vy*dt;
    if (b.x < 0 || b.x > DW || b.y < 0 || b.y > DH || duelWalls.some(w => b.x>w[0]&&b.x<w[0]+w[2]&&b.y>w[1]&&b.y<w[1]+w[3])) { b.dead = true; continue; }
    const T = b.own === 'you' ? ai : you;
    if (Math.hypot(b.x-T.x, b.y-T.y) < C.r + C.bulletR) { b.dead = true; if (!(GOD && T === you)) { T.hp--; T.hitT = 0.25; } if (T === you) { G.shakeT = 0.3; G.hurtT = 0.35; } else G.sparks.push({ x: b.x, y: b.y, t: 0.25 }); } }
  G.bullets = G.bullets.filter(b => !b.dead);
  G.shakeT = Math.max(0, G.shakeT - dt); G.hurtT = Math.max(0, G.hurtT - dt); for (const sp of G.sparks) sp.t -= dt; G.sparks = G.sparks.filter(sp => sp.t > 0);
  if (GOD && G.t > GOD_CAP) ai.hp = 0;
  if (you.hp <= 0) G.over = 'lose'; else if (ai.hp <= 0) G.over = 'win';
}
function pixWall(w){ const [x, y, ww, hh] = w; cx.fillStyle = '#1a1d21'; cx.fillRect(x, y + 4, ww, hh); cx.fillStyle = '#3b4148'; cx.fillRect(x, y, ww, hh - 4); /* 앞면(그림자) + 윗면 */
  cx.fillStyle = '#4a525b'; cx.fillRect(x, y, ww, 2); cx.fillStyle = '#2e3338'; for (let k = 8; k < ww; k += 12) cx.fillRect(x + k, y + 2, 2, hh - 6); for (let k = 8; k < hh - 4; k += 12) cx.fillRect(x, y + k, ww, 2); }
function drawDuel(G){
  const C = CONFIG.duel; cx.fillStyle = '#050807'; cx.fillRect(0,0,640,480); const PX = pixReady('hero_shoot'); cx.imageSmoothingEnabled = false;
  const sk = G.shakeT > 0 ? G.shakeT/0.3*7 : 0; // 내가 맞으면 화면 흔들림
  cx.save(); cx.translate(DX + (Math.random()-0.5)*sk, DY + (Math.random()-0.5)*sk); if (PX) { cx.fillStyle = cx.createPattern(TILE.metal, 'repeat'); cx.fillRect(0,0,DW,DH); for (const w of duelWalls) pixWall(w); }
  else { grid(0,0,DW,DH,'#16221c'); cx.fillStyle = '#2b2f33'; cx.strokeStyle = '#4a5056'; for (const w of duelWalls) { cx.fillRect(w[0],w[1],w[2],w[3]); cx.strokeRect(w[0]+0.5,w[1]+0.5,w[2]-1,w[3]-1); } }
  for (const b of G.bullets) { if (PX) { const a = Math.atan2(b.vy, b.vx); cx.save(); cx.translate(b.x, b.y); cx.rotate(a); cx.fillStyle = b.own === 'you' ? '#2a6a3a' : '#7a2a10'; cx.fillRect(-7, -2, 9, 4); cx.fillStyle = b.own === 'you' ? '#c8ffd8' : '#ffd890'; cx.fillRect(-2, -1, 5, 2); cx.restore(); } else dot(b.x, b.y, C.bulletR, b.own === 'you' ? '#9dffb8' : '#ff7a3a'); } /* 픽셀 탄 */
  [[G.you,'#9dffb8'],[G.ai,'#ff6a5a']].forEach(([A,col], i) => { const foe = (i === 0 && G.aim) ? G.aim : (i ? G.you : G.ai), a = Math.atan2(foe.y-A.y, foe.x-A.x); // 플레이어 총구 = 조준 방향
    if (i === 1 && G.mimicId) { cx.strokeStyle = '#ffd23a'; cx.lineWidth = 2; cx.beginPath(); cx.arc(A.x, A.y, C.r+5, 0, 7); cx.stroke(); label(`#${G.mimicId}`, A.x, A.y-22, '#ffd23a', 'center', 12); }
    if (PX) { const mv = Math.hypot(A.vx, A.vy) > 5; A.runT = (A.runT || 0) + (mv ? 1/60 : 0); const f = [Math.cos(a), Math.sin(a)];
      cx.fillStyle = 'rgba(0,0,0,0.35)'; cx.beginPath(); cx.ellipse(A.x, A.y + 9, 9, 4, 0, 0, 7); cx.fill(); cx.strokeStyle = col; cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(A.x, A.y + 9, 10, 4.5, 0, 0, 7); cx.stroke();
      sprite(RIMG.hero_shoot, mv ? Math.floor(A.runT*14) % 8 : 0, rowOf(f), A.x, A.y + 13, A.hitT > 0, A.hp <= 0 ? 0.4 : 1, 1.3, i ? AI_TINT : null); /* 달리며 쏘는 모션, 조준 방향을 봄 */
      cx.strokeStyle = '#111'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(A.x + f[0]*6, A.y - 6 + f[1]*6); cx.lineTo(A.x + f[0]*13, A.y - 6 + f[1]*13); cx.stroke(); /* 총 */
      if (A.flash > 0) { cx.fillStyle = '#fff6c0'; cx.fillRect(A.x + f[0]*16 - 3, A.y - 6 + f[1]*16 - 3, 6, 6); cx.fillStyle = '#ffb030'; cx.fillRect(A.x + f[0]*16 - 1, A.y - 6 + f[1]*16 - 1, 2, 2); } }
    else { cx.strokeStyle = col; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(A.x, A.y); cx.lineTo(A.x + Math.cos(a)*(C.r+7), A.y + Math.sin(a)*(C.r+7)); cx.stroke();
      if (A.flash > 0) dot(A.x + Math.cos(a)*(C.r+9), A.y + Math.sin(a)*(C.r+9), 4, '#fff6c0');
      dot(A.x, A.y, C.r, A.hitT > 0 ? '#ffffff' : (A.hp <= 0 ? '#555' : col)); }
    for (let k=0;k<C.hp;k++) { cx.fillStyle = k < A.hp ? col : '#333'; cx.fillRect(A.x - 13 + k*9, A.y + C.r + (PX ? 8 : 5), 7, 3); } });
  if (G.aim && !BOT) { cx.strokeStyle = '#9dffb8'; cx.lineWidth = 1.5; const a = G.aim; cx.beginPath(); cx.arc(a.x, a.y, 7, 0, 7); cx.moveTo(a.x-11, a.y); cx.lineTo(a.x-4, a.y); cx.moveTo(a.x+4, a.y); cx.lineTo(a.x+11, a.y); cx.moveTo(a.x, a.y-11); cx.lineTo(a.x, a.y-4); cx.moveTo(a.x, a.y+4); cx.lineTo(a.x, a.y+11); cx.stroke(); } // 조준점
  cx.restore();
  for (const sp of G.sparks) { const k = sp.t/0.25; cx.strokeStyle = `rgba(255,240,180,${k})`; cx.lineWidth = 2; for (let a=0;a<6;a++) { const r1 = 4 + (1-k)*6, r2 = 9 + (1-k)*10, an = a*Math.PI/3; cx.beginPath(); cx.moveTo(DX + sp.x + Math.cos(an)*r1, DY + sp.y + Math.sin(an)*r1); cx.lineTo(DX + sp.x + Math.cos(an)*r2, DY + sp.y + Math.sin(an)*r2); cx.stroke(); } } // AI 피격 불꽃
  if (G.hurtT > 0) { const k = G.hurtT/0.35, gr = cx.createRadialGradient(320,240,120,320,240,420); gr.addColorStop(0,'rgba(255,0,0,0)'); gr.addColorStop(1,`rgba(255,30,20,${0.55*k})`); cx.fillStyle = gr; cx.fillRect(0,0,640,480); } // 내 피격: 붉은 테두리
  label('YOU'+hackTag('duel'), DX, DY-8, '#9dffb8'); label(`AI LV ${G.AI.lv}${G.AI.lv>=10?' MASTER':''}`, DX+DW, DY-8, '#ff6a5a', 'right');
  header(G, G.blunder ? 'AI: ...?' : G.mimicId ? `당신의 동작 #${G.mimicId} 재현` : '', // AI 수치는 표시하지 않음
    G.blunder ? '#888' : G.mimicId ? '#ffd23a' : '#ff6a5a', S.lib.duel.id);
}


GAME_REG.duel = { make: newDuel, step: stepDuel, draw: drawDuel, idle: '한 경기장에서 맞붙음 · 먼저 3번 맞는 쪽이 패배',
  intro: () => `${AIs} 대전 ${S.g+1} · 데스매치. 먼저 3회 피격되는 쪽이 패배합니다.\n[이동: 방향키·WASD·드래그 · 사격: 자동]` };
