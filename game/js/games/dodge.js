/* SAMPLE — games/dodge */
// =====================================================================
// 닷지
// =====================================================================
const BW = 300, BH = 412, BOX = [[12,56],[328,56]];
const rot = (x,y,a) => [x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a)];
function dodgeThink(p, bullets, reaction, habit){
  let fx = 0, fy = 0;
  for (const b0 of bullets) {
    const bx = b0.x-b0.vx*reaction, by = b0.y-b0.vy*reaction;
    const rx = p.x-bx, ry = p.y-by, d = Math.hypot(rx,ry);
    if (d > 110 || rx*b0.vx + ry*b0.vy <= 0) continue;
    const sp = Math.hypot(b0.vx,b0.vy), px = -b0.vy/sp, py = b0.vx/sp;
    let side = (rx*px+ry*py) >= 0 ? 1 : -1;
    if (habit) side = (px*habit[0] + py*habit[1]) >= 0 ? 1 : -1;
    const w = 1/(d*d+1); fx += (px*side*1.5 + rx/d*0.5)*w; fy += (py*side*1.5 + ry/d*0.5)*w;
  }
  fx += (BW/2-p.x)*0.000002; fy += (BH/2-p.y)*0.000002;
  const m = 50; if (p.x<m) fx += 0.0008; if (p.x>BW-m) fx -= 0.0008; if (p.y<m) fy += 0.0008; if (p.y>BH-m) fy -= 0.0008;
  const n = Math.hypot(fx,fy); return n > 0.00002 ? [fx/n, fy/n] : [0,0];
}
const PLAN_DIRS = [[0,0]].concat([0,1,2,3,4,5,6,7].map(i=>[Math.cos(i*Math.PI/4), Math.sin(i*Math.PI/4)]));
function planDodge(p, bullets, reaction, speed, look, prev){
  let best = [0,0], bs = -1e9;
  for (const d of PLAN_DIRS) { let minD = 1e9;
    for (let t = 0.04; t <= look; t += 0.04) { const px = clamp(p.x + d[0]*speed*t, 5, BW-5), py = clamp(p.y + d[1]*speed*t, 5, BH-5);
      for (const b of bullets) { const dd = Math.hypot(b.x + b.vx*(t-reaction) - px, b.y + b.vy*(t-reaction) - py) - t*8; if (dd < minD) minD = dd; } }
    const ex = clamp(p.x + d[0]*speed*look, 5, BW-5), ey = clamp(p.y + d[1]*speed*look, 5, BH-5), wall = Math.min(ex, BW-ex, ey, BH-ey);
    const sc = Math.min(minD, 45) + Math.min(wall, 60)*0.15 + (prev && d[0]*prev[0]+d[1]*prev[1] > 0.7 ? 2 : 0);
    if (sc > bs) { bs = sc; best = d; } }
  return best;
}
function dodgePlayerInput(p, bullets, dt){
  if (!BOT) { let x = (keys.arrowright||keys.d?1:0) - (keys.arrowleft||keys.a?1:0), y = (keys.arrowdown||keys.s?1:0) - (keys.arrowup||keys.w?1:0);
    if (touch && Math.hypot(touch.dx,touch.dy) > 12) { x = touch.dx; y = touch.dy; } const n = Math.hypot(x,y); return n ? [x/n, y/n] : [0,0]; }
  return TEST.botDodge(p, bullets, dt);
}
function newDodge(){
  const C = CONFIG.dodge, L = S.lib.dodge, AI = { lv: L.lv, ...C.levels[L.lv-1] }; if (TEST && TEST.nomimic) AI.mimic = 0;
  if (hk('slowAI')) { AI.reaction += hackOf('slowAI').reaction; AI.decide += 0.05; } // 해킹: 신호 지연기
  const mk = () => ({ p:{x:BW/2,y:BH*0.6}, b:[], dead:false, dir:[0,0], trail:[] });
  return { kind:'dodge', shield: hk('shield') ? 1 : 0, inv: 0, you: mk(), ai: mk(), t:0, acc:0, n:0, AI, aiT:0, mimicId:0, mimicT:0, newMoves:0, mimicUses:0, blunder:false, sudden:false, over:null };
}
function spawnDodge(G){
  const C = CONFIG.dodge, k = Math.min(1, G.t/C.rampTime), sp = lerp(C.bulletSpeed.start, C.bulletSpeed.end, k)*(0.85+0.3*rng())*(G.sudden ? C.suddenDeath.speedMul : 1);
  const e = Math.floor(rng()*4), u = rng(), aimed = rng() < C.aimRatio, rx = rng()*BW, ry = rng()*BH, who = (++G.n) % 2 ? G.you : G.ai;
  const x = e===0||e===2 ? u*BW : (e===1 ? BW+6 : -6), y = e===1||e===3 ? u*BH : (e===0 ? -6 : BH+6);
  const tx = aimed ? who.p.x : rx, ty = aimed ? who.p.y : ry, dx = tx-x, dy = ty-y, n = Math.hypot(dx,dy)||1;
  for (const A of [G.you, G.ai]) if (!A.dead) A.b.push({x,y,vx:dx/n*sp,vy:dy/n*sp});
}
function moveDodger(p, dir, dt){ const C = CONFIG.dodge, R = C.playerR; p.x = clamp(p.x + dir[0]*C.playerSpeed*dt, R, BW-R); p.y = clamp(p.y + dir[1]*C.playerSpeed*dt, R, BH-R); }
function stepBullets(list, p, dt){ const C = CONFIG.dodge; let hit = false;
  for (const b of list) { b.x += b.vx*dt; b.y += b.vy*dt; if (Math.hypot(b.x-p.x, b.y-p.y) < C.playerR + C.bulletR) hit = true; }
  for (let i = list.length-1; i >= 0; i--) { const b = list[i]; if (b.x<-20||b.x>BW+20||b.y<-20||b.y>BH+20) list.splice(i,1); }
  return hit; }
function watchDodge(G, A, dir, dt){ Mimic.watch(S.lib.dodge, CONFIG.dodge, G, A.p, A.b, dir, dt, 0.05); }
function findDodgeMove(G, A){ const C = CONFIG.dodge, R = C.playerR + C.bulletR + C.safeDist;
  return Mimic.find(S.lib.dodge, C, G, A.p, A.b, 110, dir => { /* 안전 검사 */
    for (let t = 0.05; t <= C.moveHold + 0.15; t += 0.05) { const px = clamp(A.p.x + dir[0]*C.playerSpeed*Math.min(t, C.moveHold), 0, BW), py = clamp(A.p.y + dir[1]*C.playerSpeed*Math.min(t, C.moveHold), 0, BH);
      for (const b of A.b) if (Math.hypot(b.x + b.vx*t - px, b.y + b.vy*t - py) < R) return false; }
    return true; }); }
function stepDodge(G, dt){
  const C = CONFIG.dodge; G.t += dt; G.acc += dt; G.sudden = G.t >= C.maxTime;
  const si = lerp(C.spawnInterval.start, C.spawnInterval.end, Math.min(1, G.t/C.rampTime)) / (G.sudden ? C.suddenDeath.spawnMul : 1);
  while (G.acc >= si) { G.acc -= si; spawnDodge(G); }
  const dir = dodgePlayerInput(G.you.p, G.you.b, dt); G.you.dir = dir; moveDodger(G.you.p, dir, dt);
  watchDodge(G, G.you, dir, dt);
  G.aiT -= dt; G.mimicT -= dt; if (G.mimicT <= 0) G.mimicId = 0;
  if (G.aiT <= 0) { G.aiT = G.AI.decide; G.blunder = false;
    if (rng() < G.AI.mistake) { G.blunder = true; const a = rng()*7; G.ai.dir = rng() < 0.4 ? [0,0] : [Math.cos(a), Math.sin(a)]; G.aiT = G.AI.decide*2; }
    else { const m = rng() < G.AI.mimic ? findDodgeMove(G, G.ai) : null;
      const algo = G.AI.look ? planDodge(G.ai.p, G.ai.b, G.AI.reaction, C.playerSpeed, G.AI.look, G.ai.dir) : dodgeThink(G.ai.p, G.ai.b, G.AI.reaction, null);
      if (m && (m.dir[0]*algo[0] + m.dir[1]*algo[1] > C.agreeMin || (!algo[0] && !algo[1]))) { G.ai.dir = m.dir; G.mimicId = m.id; G.mimicT = 0.45; G.mimicUses++; }
      else G.ai.dir = algo; } }
  moveDodger(G.ai.p, G.ai.dir, dt);
  G.inv = Math.max(0, G.inv - dt);
  if (stepBullets(G.you.b, G.you.p, dt) && !GOD && G.inv <= 0) { if (G.shield > 0) { G.shield--; G.inv = 1.0; G.you.b = G.you.b.filter(b => Math.hypot(b.x-G.you.p.x, b.y-G.you.p.y) > 40); } else G.you.dead = true; } // 해킹: 쉴드
  if (stepBullets(G.ai.b, G.ai.p, dt) || (GOD && G.t > GOD_CAP)) G.ai.dead = true;
  const tl = C.trail.lv1 + (C.trail.lv10 - C.trail.lv1)*(G.AI.lv-1)/9; G.ai.trail.push([G.ai.p.x, G.ai.p.y, G.t]); while (G.ai.trail.length && G.t - G.ai.trail[0][2] > tl) G.ai.trail.shift();
  if (G.you.dead) G.over = 'lose'; else if (G.ai.dead) G.over = 'win';
}
function fireball(x, y, t){ const f = Math.floor(t*12) % 2; cx.fillStyle = '#5a1a08'; cx.fillRect(x-4, y-4, 8, 8); cx.fillStyle = f ? '#ff7a2a' : '#ff9a3a'; cx.fillRect(x-3, y-3, 6, 6); cx.fillStyle = '#ffe9a0'; cx.fillRect(x-1, y-1, 2 + f, 2); } /* 픽셀 불꽃탄 */
function drawDodge(G){
  cx.fillStyle = '#050807'; cx.fillRect(0,0,640,480); const PX = pixReady('hero_walk'); cx.imageSmoothingEnabled = false;
  [[G.you,'YOU'+hackTag('dodge')+(G.shield?' · 쉴드 '+G.shield:''),'#9dffb8'],[G.ai,`AI LV ${G.AI.lv}${G.AI.lv>=10?' MASTER':''}`,'#ff6a5a']].forEach(([A,name,col],i)=>{
    const [ox,oy] = BOX[i]; cx.save(); cx.translate(ox,oy); if (PX) { cx.fillStyle = cx.createPattern(TILE.stone, 'repeat'); cx.fillRect(0,0,BW,BH); cx.fillStyle = i ? 'rgba(255,60,40,0.05)' : 'rgba(60,255,120,0.04)'; cx.fillRect(0,0,BW,BH); cx.strokeStyle = '#14171b'; cx.lineWidth = 4; cx.strokeRect(2,2,BW-4,BH-4); } else grid(0,0,BW,BH,i?'#2a1414':'#0f2a1c'); cx.beginPath(); cx.rect(0,0,BW,BH); cx.clip();
    for (const b of A.b) PX ? fireball(b.x, b.y, G.t + b.x*0.01) : dot(b.x,b.y,CONFIG.dodge.bulletR,'#ff7a3a');
    if (i===1 && A.trail.length > 1) { const n = A.trail.length; for (let j=1;j<n;j++) { cx.strokeStyle = `rgba(255,${G.mimicId?210:90},${G.mimicId?60:80},${(j/n)*0.7})`; cx.lineWidth = 1 + 4*(j/n); cx.beginPath(); cx.moveTo(A.trail[j-1][0],A.trail[j-1][1]); cx.lineTo(A.trail[j][0],A.trail[j][1]); cx.stroke(); } }
    if (i===1 && G.mimicId && !A.dead) label(`#${G.mimicId}`, A.p.x, A.p.y-12, '#ffd23a', 'center');
    if (i===0 && (G.shield > 0 || G.inv > 0) && (G.inv <= 0 || Math.floor(G.inv*10)%2)) { cx.strokeStyle = '#7fd4ff'; cx.lineWidth = 2; cx.beginPath(); cx.arc(A.p.x, A.p.y, 11, 0, 7); cx.stroke(); } // 쉴드
    if (PX) { if (A.dir && (A.dir[0] || A.dir[1])) A.face = A.dir; const mv = A.dir && (A.dir[0] || A.dir[1]); A.walkT = (A.walkT || 0) + (mv ? 1/60 : 0);
      sprite(RIMG.hero_walk, mv ? Math.floor(A.walkT*12) % 8 : 0, rowOf(A.face || [0,1]), A.p.x, A.p.y + 19, false, A.dead ? 0.4 : 1, 1.5, i ? AI_TINT : null); /* 그림은 크게, 판정은 가슴의 점 하나 */
      cx.fillStyle = 'rgba(0,0,0,0.6)'; cx.beginPath(); cx.arc(A.p.x, A.p.y, 4, 0, 7); cx.fill(); cx.fillStyle = A.dead ? '#555' : col; cx.beginPath(); cx.arc(A.p.x, A.p.y, 3, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.fillRect(A.p.x - 1, A.p.y - 1, 2, 2); } /* 판정 점 */
    else dot(A.p.x,A.p.y,CONFIG.dodge.playerR+(i?1:0), A.dead?'#555':col); if (A.dead) label('HIT', A.p.x, A.p.y-10, '#ff3b2f', 'center');
    cx.restore(); label(name, ox, oy-10, col);
  });
  header(G, G.blunder ? 'AI: ...?' : G.mimicId ? `당신의 동작 #${G.mimicId} 재현` : '', // AI 수치(반응·오차)는 표시하지 않음 — 느낌으로 전달
    G.blunder ? '#888' : G.mimicId ? '#ffd23a' : '#ff6a5a', S.lib.dodge.id);
}


GAME_REG.dodge = { make: newDodge, step: stepDodge, draw: drawDodge, idle: '같은 탄막을 나란히 피함 · 먼저 맞는 쪽이 패배',
  intro: () => `${AIs} 대전 ${S.g+1} · 닷지. 동일 탄막 회피 대결. 먼저 피격되는 쪽이 패배합니다.` };
