/* SAMPLE — 공용 '따라 하기' 모듈 (닷지·데스매치)
   watch: 탄이 가까이 왔다가 맞지 않고 지나가면, 그동안 피한 방향을 '탄이 날아온 각도 기준'으로 저장
   find : 비슷한 각도의 탄이 오면 저장된 동작을 꺼냄. 그 판에서 방금 한 동작은 제외, safe(dir)가 false면 쓰지 않음 */
const Mimic = {
  watch(L, C, G, pos, bullets, dir, dt, minMove){
    for (const b of bullets) { if (b.done) continue;
      const rx = pos.x-b.x, ry = pos.y-b.y, d = Math.hypot(rx,ry), appr = rx*b.vx + ry*b.vy > 0;
      if (!b.w && appr && d < C.nearDist) b.w = { ang: Math.atan2(b.vy,b.vx), side: Math.sign(b.vx*ry - b.vy*rx) || 1, sx:0, sy:0 };
      if (b.w) { b.w.sx += dir[0]*dt; b.w.sy += dir[1]*dt;
        if (!appr) { const n = Math.hypot(b.w.sx,b.w.sy);
          if (n > minMove && d < C.nearDist*1.5) { const r = rot(b.w.sx/n, b.w.sy/n, -b.w.ang);
            L.moves.push({ id: ++L.id, ang: b.w.ang, side: b.w.side, rx: r[0], ry: r[1], g: S.g, t: G.t }); G.newMoves++;
            if (C.moveLibMax && L.moves.length > C.moveLibMax) L.moves.shift(); }
          b.done = true; b.w = null; } } }
  },
  find(L, C, G, pos, bullets, range, safe){
    if (!L.moves.length) return null;
    let tb = null, td = 1e9;
    for (const b of bullets) { const rx = pos.x-b.x, ry = pos.y-b.y, d = Math.hypot(rx,ry); if (d < range && rx*b.vx+ry*b.vy > 0 && d < td) { td = d; tb = b; } }
    if (!tb) return null;
    const ang = Math.atan2(tb.vy,tb.vx), side = Math.sign(tb.vx*(pos.y-tb.y) - tb.vy*(pos.x-tb.x)) || 1;
    let best = null, bd = 1e9;
    for (const m of L.moves) { if (m.g === S.g && G.t - m.t < C.liveDelay) continue;
      const df = Math.abs(Math.atan2(Math.sin(m.ang-ang), Math.cos(m.ang-ang))); if (df < bd) { bd = df; best = m; } }
    if (!best || bd > C.moveMatchDeg*Math.PI/180) return null;
    const dir = rot(best.rx, best.side === side ? best.ry : -best.ry, ang);
    return safe(dir) ? { id: best.id, dir } : null;
  },
};
