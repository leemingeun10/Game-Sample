/* SAMPLE — games/race */
// =====================================================================
// 탑다운 레이스
// =====================================================================
const RT = (() => { // 트랙 미리 계산: 중앙선, 최적 라인, 목표 속도
  const C = CONFIG.race, P = C.track, n = P.length, pts = [];
  const cr = (a,b,c,d,t) => { const t2=t*t, t3=t2*t; return [0,1].map(i => 0.5*((2*b[i])+(-a[i]+c[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t2+(-a[i]+3*b[i]-3*c[i]+d[i])*t3)); };
  for (let i=0;i<n;i++) for (let k=0;k<20;k++) pts.push(cr(P[(i-1+n)%n], P[i], P[(i+1)%n], P[(i+2)%n], k/20));
  const m = pts.length, nor = [], s = [0];
  for (let i=0;i<m;i++) { const a = pts[(i-1+m)%m], b = pts[(i+1)%m], dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx,dy); nor.push([-dy/l, dx/l]); if (i) s.push(s[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1])); }
  const len = s[m-1] + Math.hypot(pts[0][0]-pts[m-1][0], pts[0][1]-pts[m-1][1]);
  // 최적 라인: 중앙선을 도로 안에서 반복적으로 펴서 곡률을 줄임
  const lim = C.width/2 - 10; let off = new Array(m).fill(0);
  const posAt = (o,i) => [pts[i][0] + nor[i][0]*o[i], pts[i][1] + nor[i][1]*o[i]];
  for (let it=0; it<300; it++) { const no = off.slice();
    for (let i=0;i<m;i++) { const a = posAt(off,(i-1+m)%m), b = posAt(off,(i+1)%m), mid = [(a[0]+b[0])/2, (a[1]+b[1])/2];
      no[i] = clamp(off[i] + ((mid[0]-pts[i][0])*nor[i][0] + (mid[1]-pts[i][1])*nor[i][1] - off[i])*0.5, -lim, lim); }
    off = no; }
  // 목표 속도: 곡률 → 코너 한계 속도, 감속 구간 역방향 계산
  const speedFor = o => { const v = new Array(m);
    for (let i=0;i<m;i++) { const a = posAt(o,(i-2+m)%m), b = posAt(o,i), c = posAt(o,(i+2)%m);
      const ab = Math.hypot(b[0]-a[0],b[1]-a[1]), bc = Math.hypot(c[0]-b[0],c[1]-b[1]), ac = Math.hypot(c[0]-a[0],c[1]-a[1]);
      const area = Math.abs((b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]))/2, k = area > 1e-6 ? 4*area/(ab*bc*ac) : 0;
      v[i] = Math.min(C.car.maxSpeed, k > 1e-5 ? Math.sqrt(C.aLat/k) : C.car.maxSpeed); }
    for (let rep=0; rep<2; rep++) for (let i=m-1;i>=0;i--) { const j = (i+1)%m, ds = Math.hypot(pts[j][0]-pts[i][0], pts[j][1]-pts[i][1]); v[i] = Math.min(v[i], Math.sqrt(v[j]*v[j] + 2*C.car.brake*0.7*ds)); }
    return v; };
  const vOpt = speedFor(off), secT = new Array(C.sectors).fill(0); // 최적 라인으로 각 구간을 지나는 예상 시간
  for (let i=0;i<m;i++) { const j = (i+1)%m, ds = Math.hypot(pts[j][0]-pts[i][0], pts[j][1]-pts[i][1]); secT[Math.floor(i/m*C.sectors)] += ds/Math.max(30, vOpt[i]); }
  return { pts, nor, s, len, m, opt: off, vOpt, vMid: speedFor(new Array(m).fill(0)), posAt, secT };
})();
function nearestIdx(x, y, hint){ // 트랙 위 가장 가까운 점 — 트랙 전체 탐색 (잔디를 가로질러 다른 구간으로 넘어가도 정확히 추적)
  const m = RT.m; let best = 0, bd = 1e9;
  const range = m;
  for (let k = 0; k < range; k++) { const i = k, p = RT.pts[i], d = (p[0]-x)**2 + (p[1]-y)**2; if (d < bd) { bd = d; best = i; } }
  return best; }
function gateIdx(g){ return Math.round(g * RT.m / CONFIG.race.gates) % RT.m; }
function lateral(x, y, i){ const p = RT.pts[i], nr = RT.nor[i]; return (x-p[0])*nr[0] + (y-p[1])*nr[1]; }
function sectorOf(i){ return Math.floor(i / RT.m * CONFIG.race.sectors); }
let skidCvs = null, skidCx = null, trackCvs = null;
function buildTrackArt(){ // 잔디·도로·연석·출발선을 한 번만 그려 둠
  trackCvs = document.createElement('canvas'); trackCvs.width = DW; trackCvs.height = DH; const g = trackCvs.getContext('2d'), C = CONFIG.race;
  g.fillStyle = '#2c5232'; g.fillRect(0,0,DW,DH); /* 2026-12-08 더 밝게 */
  for (let i=0;i<2600;i++) { g.fillStyle = rng() < 0.5 ? 'rgba(60,110,62,0.5)' : 'rgba(30,62,36,0.5)'; g.fillRect(rng()*DW, rng()*DH, 2, 2); }
  const path = () => { g.beginPath(); RT.pts.forEach((p,i) => i ? g.lineTo(p[0],p[1]) : g.moveTo(p[0],p[1])); g.closePath(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  path(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = C.width + 14; g.stroke();          // 그림자
  path(); g.strokeStyle = '#d8d8d8'; g.lineWidth = C.width + 8; g.setLineDash([10,10]); g.stroke(); // 연석(흰)
  path(); g.strokeStyle = '#c8322a'; g.lineDashOffset = 10; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; // 연석(빨강)
  path(); g.strokeStyle = '#555a62'; g.lineWidth = C.width; g.stroke();                          // 아스팔트
  for (let i=0;i<1800;i++) { const k = Math.floor(rng()*RT.m), p = RT.pts[k], nr = RT.nor[k], o = (rng()-0.5)*(C.width-6); g.fillStyle = rng()<0.5?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.12)'; g.fillRect(p[0]+nr[0]*o, p[1]+nr[1]*o, 2, 2); }
  path(); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1.5; g.setLineDash([12,14]); g.stroke(); g.setLineDash([]); // 중앙 점선
  const p0 = RT.pts[0], nr = RT.nor[0], hw = C.width/2; // 출발선(체크무늬)
  for (let k=0;k<8;k++) for (let r=0;r<2;r++) { g.fillStyle = (k+r)%2 ? '#111' : '#eee'; const o = -hw + k*C.width/8, t = [-(nr[1]), nr[0]];
    g.save(); g.translate(p0[0] + nr[0]*o + t[0]*r*6, p0[1] + nr[1]*o + t[1]*r*6); g.rotate(Math.atan2(nr[1], nr[0])); g.fillRect(0,0,C.width/8+0.5,6); g.restore(); }
  { const t = document.createElement('canvas'); t.width = DW/2; t.height = DH/2; const tg = t.getContext('2d'); tg.drawImage(trackCvs, 0, 0, DW/2, DH/2); /* 픽셀화: 절반으로 줄였다가 계단식으로 키움 */
    g.clearRect(0,0,DW,DH); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, DW, DH); }
  skidCvs = document.createElement('canvas'); skidCvs.width = DW; skidCvs.height = DH; skidCx = skidCvs.getContext('2d');
}
function newRace(){
  const C = CONFIG.race, L = S.lib.race, AI = { lv: L.lv, ...C.levels[L.lv-1] }; if (TEST && TEST.nomimic) AI.mimic = 0;
  if (!trackCvs) buildTrackArt(); /* 긁힘 자국은 판이 바뀌어도 남고, 새 판마다 조금씩 옅어짐 (지난 대전들의 흔적) */
  skidCx.save(); skidCx.globalCompositeOperation = 'destination-out'; skidCx.fillStyle = 'rgba(0,0,0,0.35)'; skidCx.fillRect(0,0,DW,DH); skidCx.restore();
  const i0 = RT.m - 6, p = RT.pts[i0], nr = RT.nor[i0], h = Math.atan2(RT.pts[0][1]-p[1], RT.pts[0][0]-p[0]);
  const mk = side => ({ x: p[0] + nr[0]*side*12, y: p[1] + nr[1]*side*12, h, vx:0, vy:0, idx: i0, lap: 0, prog: -1, gate: 0, started: false, sec: sectorOf(i0), secT: 0, secOffs: [], lapT: 0, offTrack: false, skid: false, done: false });
  const R_ = { kind:'race', you: mk(-1), ai: mk(1), t:0, AI, mimicId:0, mimicT:0, mimicSec:-1, devSum:0, devN:0, rec:0, stuckT:0, newMoves:0, mimicUses:0, blunder:false, blunderT:0, sudden:false, over:null, countdown: 1.2 };
  if (hk('throttle')) R_.ai.speedMul = hackOf('throttle').mul; if (hk('grip')) R_.you.noGrass = true; // 해킹: 출력 제한기 · 접지 칩
  return R_;
}
function carPhysics(G, c, inp, dt){
  const C = CONFIG.race, K = C.car, f = [Math.cos(c.h), Math.sin(c.h)];
  let fwd = c.vx*f[0] + c.vy*f[1], lat = -c.vx*f[1] + c.vy*f[0];
  const sp = Math.hypot(c.vx, c.vy);
  c.h += inp.steer * K.steer * Math.min(1, sp/90) * (fwd >= 0 ? 1 : -1) * dt;
  const topNow = K.maxSpeed * (c.speedMul || 1) * ((c.offTrack && !c.noGrass) ? C.grass.maxSpeedMul : 1);
  if (inp.gas > 0) { if (fwd < topNow) fwd = Math.min(topNow, fwd + K.accel*inp.gas*dt); } else if (inp.gas < 0) fwd -= (fwd > 0 ? K.brake : K.accel*0.5)*(-inp.gas)*dt;
  const grass = c.offTrack && !c.noGrass, top = K.maxSpeed * (c.speedMul || 1) * (grass ? C.grass.maxSpeedMul : 1), drag = K.drag + (grass ? C.grass.drag : 0); // speedMul·noGrass: 해킹
  fwd -= fwd*drag*dt; fwd = clamp(fwd, -top*0.4, Math.max(top, Math.min(fwd, K.maxSpeed)) ); if (fwd > top) fwd -= (fwd-top)*3*dt;
  lat -= lat*Math.min(1, K.grip*dt);                                  // 옆미끄러짐 감쇠(그립)
  const f2 = [Math.cos(c.h), Math.sin(c.h)];
  c.vx = f2[0]*fwd - f2[1]*lat; c.vy = f2[1]*fwd + f2[0]*lat;
  c.skid = Math.abs(lat) > 45 || (Math.abs(inp.steer) > 0.8 && sp > 170);
  c.x += c.vx*dt; c.y += c.vy*dt;
  if (c.x < K.r || c.x > DW-K.r) { c.x = clamp(c.x, K.r, DW-K.r); c.vx *= -0.4; } if (c.y < K.r || c.y > DH-K.r) { c.y = clamp(c.y, K.r, DH-K.r); c.vy *= -0.4; }
  // 진행도·랩
  const ni = nearestIdx(c.x, c.y, c.idx); c.idx = ni; c.offTrack = Math.abs(lateral(c.x, c.y, ni)) > C.width/2;
  // 체크포인트: 다음 체크포인트 선을 앞쪽 방향으로 넘으면 통과 (도로 폭+12px 안에서만)
  const gi = gateIdx(c.gate), gp = RT.pts[gi], nr = RT.nor[gi], tg = [nr[1], -nr[0]];
  const along = (c.x-gp[0])*tg[0] + (c.y-gp[1])*tg[1], side = (c.x-gp[0])*nr[0] + (c.y-gp[1])*nr[1];
  if (c.prevAlong !== undefined && c.prevAlong < 0 && along >= 0 && along < 30 && Math.abs(side) < C.width/2 + 12) {
    if (c.gate === 0) { if (c.started) { c.lap++; c.lastLapT = c.lapT; c.lapT = 0; if (c.lap >= C.laps) c.done = true; } c.started = true; }
    c.gate = (c.gate + 1) % C.gates; c.gateFlash = 0.4; }
  c.prevAlong = (gateIdx(c.gate) === gi) ? along : (c.x-RT.pts[gateIdx(c.gate)][0])*RT.nor[gateIdx(c.gate)][1] - (c.y-RT.pts[gateIdx(c.gate)][1])*RT.nor[gateIdx(c.gate)][0];
  // 순위용 진행도 = 지난 체크포인트 수 + 다음 체크포인트까지 남은 비율
  const passed = c.lap*C.gates + (c.started ? (c.gate === 0 ? C.gates : c.gate) : 0), gapLen = RT.m / C.gates;
  let toNext = (gateIdx(c.gate) - ni + RT.m) % RT.m; if (toNext > gapLen*1.5) toNext = gapLen;
  c.prog = passed + (c.started ? 1 - toNext/gapLen : 0) - (c.started && c.gate === 0 ? 1 : 0);
  c.gateFlash = Math.max(0, (c.gateFlash || 0) - dt);
  c.lapT += dt;
  if (skidCx && c.skid && !c.offTrack) { skidCx.fillStyle = 'rgba(10,10,10,0.35)'; const b = [-Math.cos(c.h)*6, -Math.sin(c.h)*6], sd = [-Math.sin(c.h)*4, Math.cos(c.h)*4];
    skidCx.fillRect(c.x + b[0] + sd[0] - 1, c.y + b[1] + sd[1] - 1, 2, 2); skidCx.fillRect(c.x + b[0] - sd[0] - 1, c.y + b[1] - sd[1] - 1, 2, 2); }
}
// 운전 두뇌: 목표 라인(오프셋 배열)을 따라가며 목표 속도에 맞춰 가속/감속 — AI와 테스트 봇 공용
function drive(G, c, P, offsFor, track){ // track: '당신의 라인' 재현 중 → 선을 확실히 밟음
  const C = CONFIG.race, sp = Math.hypot(c.vx, c.vy), ds = RT.len/RT.m;
  const aheadN = track ? Math.max(2, Math.round((8 + sp*0.05)/ds)) : Math.max(3, Math.round((P.look + sp*0.12)/ds));
  const ti = (c.idx + aheadN) % RT.m, o = offsFor(ti), tp = [RT.pts[ti][0] + RT.nor[ti][0]*o, RT.pts[ti][1] + RT.nor[ti][1]*o];
  let da = Math.atan2(tp[1]-c.y, tp[0]-c.x) - c.h; da = Math.atan2(Math.sin(da), Math.cos(da));
  let steer = clamp(da*2.2 + (track ? 0 : gauss()*P.steerNoise), -1, 1);
  if (track) steer = clamp(steer - (lateral(c.x, c.y, c.idx) - offsFor(c.idx))*0.12, -1, 1); // 선에서 옆으로 벗어난 만큼 되돌림
  const vi = (c.idx + Math.round((track ? Math.max(aheadN, Math.round((P.look + sp*0.12)/ds)) : aheadN)*0.6)) % RT.m;
  const vt = (track ? Math.min(RT.vMid[vi], RT.vOpt[vi]) : lerp(RT.vMid[vi], RT.vOpt[vi], P.line)) * P.speedK * (c.offTrack ? 0.6 : 1); // 남의 라인을 탈 땐 보수적인 속도
  let gas = sp < vt ? 1 : (sp > vt + 12 ? -1 : 0.2);
  return { steer, gas };
}
function aiOffsets(G){ // AI가 따라갈 라인: 자기 라인(중앙↔최적) 또는 '당신의 라인'(구간 재현)
  const L = S.lib.race, P = G.AI;
  return i => { const sec = sectorOf(i), rec = G.mimicSec === sec ? L.best[sec] : null;
    if (rec) { const k = clamp(Math.floor((i - rec.i0 + RT.m) % RT.m / Math.max(1, rec.n) * rec.offs.length), 0, rec.offs.length-1); return rec.offs[k]; }
    return RT.opt[i] * P.line; }; }
function racePlayerInput(G){
  const c = G.you;
  if (!BOT) { let steer = (keys.arrowright||keys.d?1:0) - (keys.arrowleft||keys.a?1:0), gas = (keys.arrowup||keys.w?1:0) - (keys.arrowdown||keys.s?1:0);
    if (touch) { steer = clamp(touch.dx/60, -1, 1); gas = touch.dy > 40 ? -1 : 1; } return { steer, gas }; } // 폰: 좌우 드래그로 조향, 자동 가속(아래로 끌면 브레이크)
  return TEST.botRace(G);
}
function recordSector(G, c, dt){ // 플레이어가 구간을 지날 때마다: 그 구간을 가장 빨리 지난 기록이면 라인 저장
  const L = S.lib.race, sec = sectorOf(c.idx);
  c.secOffs.push(lateral(c.x, c.y, c.idx)); c.secT += dt;
  if (sec !== c.sec) { const old = c.sec;
    if (c.secOffs.length > 3 && !c.offTrackSec && G.t > 0.5) { const prev = L.best[old];
      L.moves.push({ id: ++L.id, sec: old }); G.newMoves++;
      if (!prev || c.secT < prev.time) L.best[old] = { id: L.id, time: c.secT, offs: c.secOffs.slice(), i0: Math.floor(old*RT.m/CONFIG.race.sectors), n: Math.ceil(RT.m/CONFIG.race.sectors) }; }
    c.sec = sec; c.secOffs = []; c.secT = 0; c.offTrackSec = false; }
  if (c.offTrack) c.offTrackSec = true;
}
function stepRace(G, dt){
  const C = CONFIG.race, you = G.you, ai = G.ai;
  if (G.countdown > 0) { G.countdown -= dt; return; }
  G.t += dt;
  carPhysics(G, you, racePlayerInput(G), dt); recordSector(G, you, dt);
  // AI: 구간에 들어설 때 '당신의 라인'을 쓸지 결정
  const sec = sectorOf(ai.idx);
  if (sec !== G.aiSec) { G.aiSec = sec; const rec = S.lib.race.best[sec];
    const Lr = S.lib.race; Lr.aiBest = Lr.aiBest || {};
    if (G.aiSecStart !== undefined && G.aiPrevSec !== undefined && !G.aiPrevMim) { const tt = G.t - G.aiSecStart; Lr.aiBest[G.aiPrevSec] = Math.min(Lr.aiBest[G.aiPrevSec] || 1e9, tt); } // AI 자신의 구간 기록
    G.aiSecStart = G.t; G.aiPrevSec = sec;
    const own = Lr.aiBest[sec] || RT.secT[sec]/G.AI.speedK, tol = lerp(0.8, 0.0, (G.AI.lv-1)/9), good = rec && rec.time <= own*(1 + tol); // 좋은 라인만: 자기 기록보다 (레벨이 높을수록 엄격하게) 빠를 때 // 좋은 라인만 따라 함: 레벨이 높을수록 기준이 엄격
    G.mimicSec = (good && rng() < G.AI.mimic) ? sec : -1; G.aiPrevMim = G.mimicSec >= 0; if (G.mimicSec >= 0) { G.mimicId = rec.id; G.mimicT = 1.2; G.mimicUses++; } }
  G.mimicT -= dt; if (G.mimicT <= 0 && G.mimicSec < 0) G.mimicId = 0;
  const tracking = G.mimicSec >= 0 && !(TEST && TEST.notrack), offs = aiOffsets(G);
  let inp = drive(G, ai, G.AI, offs, tracking);
  if (G.mimicSec >= 0) { G.devSum += Math.abs(lateral(ai.x, ai.y, ai.idx) - offs(ai.idx)); G.devN++; } // 유도선 이탈 거리(테스트 기록)
  // 박힘 회복: 속도가 거의 0인 채로 일정 시간 → 후진하며 반대로 조향
  const rc = CONFIG.race.recover[G.AI.lv-1], aiSp = Math.hypot(ai.vx, ai.vy);
  if (rc) { if (G.rec > 0) { G.rec -= dt; inp = { steer: -Math.sign(inp.steer || 1), gas: -rc.power }; }
    else { const K_ = CONFIG.race.car, edge = ai.x < 14 || ai.x > DW-14 || ai.y < 14 || ai.y > DH-14; G.stuckT = (aiSp < 25 && (ai.offTrack || edge) && G.t > 1) ? (G.stuckT||0) + dt : 0; /* 벽·잔디에서 멈췄을 때만 */ if (G.stuckT > rc.wait) { G.rec = rc.back; G.stuckT = 0; G.recovers = (G.recovers||0) + 1; } } }
  else if (aiSp < 25) G.stuckT = (G.stuckT||0) + dt;
  G.blunderT -= dt; if (G.blunderT <= 0) G.blunder = false;
  if (!(G.rec > 0) && !tracking && !G.blunder && rng() < G.AI.mistake*dt) { /* 유도선 재현 중에는 실수하지 않음 */ G.blunder = true; G.blunderT = 0.5 + rng()*0.5; G.blunderSteer = (rng() < 0.5 ? -1 : 1)*0.8; }
  if (G.blunder && !(G.rec > 0)) inp = { steer: G.blunderSteer, gas: 1 }; // 실수: 코너 과속·조향 늦음
  carPhysics(G, ai, inp, dt);
  const dx = ai.x-you.x, dy = ai.y-you.y, d = Math.hypot(dx,dy), R = C.car.r*2; // 차끼리 부딪힘
  if (d < R && d > 0) { const nx = dx/d, ny = dy/d, push = (R-d)/2; ai.x += nx*push; ai.y += ny*push; you.x -= nx*push; you.y -= ny*push;
    const rv = (ai.vx-you.vx)*nx + (ai.vy-you.vy)*ny; if (rv < 0) { ai.vx -= rv*nx*0.6; ai.vy -= rv*ny*0.6; you.vx += rv*nx*0.6; you.vy += rv*ny*0.6; } }
  if (you.done || ai.done) G.over = you.done && (!ai.done || you.prog >= ai.prog) ? 'win' : 'lose';
  else if (G.t >= C.maxTime) G.over = you.prog > ai.prog ? 'win' : 'lose';
  if (GOD && G.over === 'lose' && !ai.done) G.over = null;
}
function drawCar(c, col, dark){
  if (pixReady('kart')) { const i = ((Math.round((c.h - Math.PI/2)/(Math.PI/8)) % 16) + 16) % 16, ai = col === '#ff6a5a', fx = Math.cos(c.h), fy = Math.sin(c.h); /* 16방향 카트 + 탄 캐릭터 */
    cx.imageSmoothingEnabled = false;
    cx.fillStyle = ai ? 'rgba(255,90,70,0.16)' : 'rgba(255,240,170,0.18)'; cx.beginPath(); cx.moveTo(c.x + fx*10, c.y + fy*10); cx.lineTo(c.x + fx*34 - fy*12, c.y + fy*34 + fx*12); cx.lineTo(c.x + fx*34 + fy*12, c.y + fy*34 - fx*12); cx.closePath(); cx.fill(); /* 전조등 빛: 앞쪽 */
    cx.fillStyle = 'rgba(0,0,0,0.4)'; cx.beginPath(); cx.ellipse(c.x, c.y + 3, 13, 6, 0, 0, 7); cx.fill(); cx.strokeStyle = col; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(c.x, c.y + 3, 14, 7, 0, 0, 7); cx.stroke(); /* 발밑 고리 */
    cx.filter = ai ? AI_TINT + ' brightness(1.3)' : 'brightness(1.45) saturate(1.4)'; cx.drawImage(RIMG.kart, i*28, 0, 28, 28, Math.round(c.x - 24), Math.round(c.y - 31), 48, 48); cx.filter = 'none';
    const ax = c.x + fx*22, ay = c.y + fy*22; cx.fillStyle = '#000'; cx.beginPath(); cx.moveTo(ax + fx*7, ay + fy*7); cx.lineTo(ax - fy*6 - fx*3, ay + fx*6 - fy*3); cx.lineTo(ax + fy*6 - fx*3, ay - fx*6 - fy*3); cx.closePath(); cx.fill();
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(ax + fx*5, ay + fy*5); cx.lineTo(ax - fy*4 - fx*2, ay + fx*4 - fy*2); cx.lineTo(ax + fy*4 - fx*2, ay - fx*4 - fy*2); cx.closePath(); cx.fill(); /* 진행 방향 화살표 */
    if (c.skid && !c.offTrack) { cx.fillStyle = 'rgba(220,220,220,0.4)'; cx.fillRect(c.x - fx*14 + (Math.random()-0.5)*6 - 2, c.y - fy*14 + (Math.random()-0.5)*6 - 2, 4, 4); } /* 긁힐 때 먼지 */
    return; }
  cx.save(); cx.translate(c.x, c.y); cx.rotate(c.h);
  cx.fillStyle = 'rgba(0,0,0,0.4)'; cx.fillRect(-9, -5, 20, 12);                   // 그림자
  cx.fillStyle = '#111'; [[-7,-6],[4,-6],[-7,4],[4,4]].forEach(([x,y]) => cx.fillRect(x, y, 5, 2.5)); // 바퀴
  const gr = cx.createLinearGradient(0,-5,0,5); gr.addColorStop(0, col); gr.addColorStop(1, dark);
  cx.fillStyle = gr; cx.beginPath(); cx.moveTo(10,0); cx.lineTo(6,-5); cx.lineTo(-9,-5); cx.lineTo(-10,0); cx.lineTo(-9,5); cx.lineTo(6,5); cx.closePath(); cx.fill();
  cx.fillStyle = 'rgba(180,220,255,0.85)'; cx.fillRect(1,-3.5,4,7);                // 앞유리
  cx.fillStyle = 'rgba(255,255,255,0.25)'; cx.fillRect(-7,-4,10,1.5);             // 하이라이트
  cx.restore(); }
function drawRace(G){
  const C = CONFIG.race, L = S.lib.race; cx.fillStyle = '#050807'; cx.fillRect(0,0,640,480);
  cx.save(); cx.translate(DX, DY); cx.drawImage(trackCvs, 0, 0); cx.drawImage(skidCvs, 0, 0);
  if (G.mimicSec >= 0 && L.best[G.mimicSec]) { const r = L.best[G.mimicSec]; cx.strokeStyle = 'rgba(255,210,60,0.85)'; cx.lineWidth = 2; cx.setLineDash([5,4]); cx.beginPath(); // 재현 중인 '당신의 라인'
    for (let k=0;k<r.offs.length;k++) { const i = (r.i0 + Math.floor(k/r.offs.length*r.n)) % RT.m, p = RT.pts[i], nr = RT.nor[i]; const x = p[0]+nr[0]*r.offs[k], y = p[1]+nr[1]*r.offs[k]; k ? cx.lineTo(x,y) : cx.moveTo(x,y); }
    cx.stroke(); cx.setLineDash([]); }
  [[G.you.gate, 1], [(G.you.gate + 1) % C.gates, 0.3]].forEach(([g, a]) => { const i = gateIdx(g), p = RT.pts[i], nr = RT.nor[i], hw = C.width/2 + 4; // 체크포인트 선
    cx.strokeStyle = g === 0 ? `rgba(255,255,255,${a})` : `rgba(255,210,60,${a})`; cx.lineWidth = a === 1 ? 3 : 2; cx.setLineDash(a === 1 ? [] : [4,4]);
    cx.beginPath(); cx.moveTo(p[0] - nr[0]*hw, p[1] - nr[1]*hw); cx.lineTo(p[0] + nr[0]*hw, p[1] + nr[1]*hw); cx.stroke(); cx.setLineDash([]);
    if (a === 1) { const tg = [nr[1], -nr[0]]; cx.fillStyle = cx.strokeStyle; cx.beginPath(); cx.moveTo(p[0] + tg[0]*9, p[1] + tg[1]*9); cx.lineTo(p[0] + nr[0]*5, p[1] + nr[1]*5); cx.lineTo(p[0] - nr[0]*5, p[1] - nr[1]*5); cx.closePath(); cx.fill(); } });
  drawCar(G.ai, '#ff6a5a', '#8a2a20'); drawCar(G.you, '#9dffb8', '#2a7a44');
  if (G.you.gateFlash > 0) label('CHECK', G.you.x, G.you.y - 14, '#ffd23a', 'center', 11);
  if (G.mimicId) label(`#${G.mimicId}`, G.ai.x, G.ai.y - 14, '#ffd23a', 'center', 12);
  if (G.countdown > 0) label(G.countdown > 0.6 ? 'READY' : 'GO', DW/2, DH/2, '#fff', 'center', 30);
  cx.restore();
  label(`YOU${hackTag('race')}  LAP ${Math.min(C.laps, G.you.lap+1)}/${C.laps}  체크 ${G.you.started ? (G.you.gate === 0 ? C.gates : G.you.gate) : 0}/${C.gates}`, DX, DY-8, '#9dffb8');
  label(`AI LV ${G.AI.lv}${G.AI.lv>=10?' MASTER':''}  LAP ${Math.min(C.laps, G.ai.lap+1)}/${C.laps}`, DX+DW, DY-8, '#ff6a5a', 'right');
  header(G, G.blunder ? 'AI: ...?' : G.mimicId ? `당신의 라인 #${G.mimicId} 재현` : (G.you.prog >= G.ai.prog ? '1위' : '2위'),
    G.blunder ? '#888' : G.mimicId ? '#ffd23a' : '#ddd', L.id);
}


GAME_REG.race = { make: newRace, step: stepRace, draw: drawRace, idle: '같은 트랙을 동시에 달림 · 3바퀴 먼저 완주하면 승리',
  intro: () => `${AIs} 대전 ${S.g+1} · 레이스. ${CONFIG.race.laps}바퀴를 먼저 완주하는 쪽이 승리합니다.\n[가속 ↑·W · 브레이크 ↓·S · 조향 ←→·AD / 폰: 좌우로 끌어 조향, 자동 가속]` };
