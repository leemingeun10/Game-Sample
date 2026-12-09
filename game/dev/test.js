/* SAMPLE — 테스트 전용 (출시 빌드에서는 이 파일과 index.html의 로더 한 줄을 뺀다)
   주소 옵션: test=1 (필수) · bot=smart/habit/random/wide/idle · fast=1 · seed · game=dodge/duel/race/cycle/alt/random/weak
             lv · god=1 · hacks=all · nomimic=1 · notrack=1 · boxes=0 · noescape=1 · capture=1 · sample */
(() => {
  const Q = new URLSearchParams(location.search), g = k => Q.get(k);
  const T = window.TEST = {
    bot: g('bot'), fast: g('fast') === '1', god: g('god') === '1', seed: g('seed'), lv: g('lv'), hacksAll: g('hacks') === 'all',
    nomimic: g('nomimic') === '1', notrack: g('notrack') === '1', game: g('game'), boxes: g('boxes') !== '0', noescape: g('noescape') === '1',
    capture: g('capture') === '1', sample: g('sample'), log: [], err: [], done: null, foodSpend: 0,
  };
  window.__LOG = T.log; window.__ERR = T.err;
  Object.defineProperty(window, '__DONE', { get: () => T.done });
  window.addEventListener('error', e => T.err.push(String(e.message)));

  /* 봇의 게임 선택 */
  T.botGame = () => {
    if (T.game === 'random') return GAMES[Math.floor(rng()*GAMES.length)];
    if (T.game === 'weak') return GAMES.slice().sort((a, b) => S.lib[a].lv - S.lib[b].lv)[0];
    if (T.game === 'alt') return GAMES[S.g % 2];
    if (T.game === 'cycle') return GAMES[S.g % GAMES.length];
    return GAMES.includes(T.game) ? T.game : 'dodge';
  };
  /* 봇의 생활 관리: 배고프면 사 먹고, 졸리면 잠, 여유가 있으면 해금·박스 */
  T.botCare = () => {
    const N = CONFIG.needs;
    if (S.food < 45 && !S.foodItem) { for (const i of [1,0]) if (S.credit >= N.menu[i].cost) { buyFood(i); break; } }
    while (S.foodItem && S.foodItem.left > 0) biteFood(); if (S.foodItem && S.foodItem.left === 0) { while (foodGroup.children.length) foodGroup.remove(foodGroup.children[0]); S.foodItem = null; }
    if (S.inv.term) { const lk = CONFIG.hacks.find(h => !S.inv.installed[h.id]); if (lk && S.credit >= CONFIG.hackUnlock + 160) unlockHack(lk.id); } /* 봇: 남는 크레딧으로 특전을 차례로 해금 */
    if (T.boxes) { if (S.inv.core && S.inv.part && !T.noescape) { S.inv.core--; S.inv.part--; startEscape(); return true; } /* 조립·굴착 생략 */
      if (!S.boxItem && S.credit >= CONFIG.box.price + 160) { buyBox(); openBox(); } }
    if (S.sleep < 40) { doSleep(); return true; }
    return false;
  };
  /* 닷지 봇 (반응 0.18초) */
  const mem = { t: 0, dir: [0,0] };
  T.botDodge = (p, bullets, dt) => {
    mem.t -= dt; if (mem.t > 0) return mem.dir;
    if (T.bot === 'random') { mem.t = 0.3; const a = rng()*7; return mem.dir = rng()<0.15?[0,0]:[Math.cos(a),Math.sin(a)]; }
    mem.t = 0.10; return mem.dir = dodgeThink(p, bullets, 0.18, T.bot==='habit' ? [-Math.SQRT1_2, -Math.SQRT1_2] : null);
  };
  /* 데스매치 봇 */
  T.botDuel = (G, dt) => {
    const p = G.you, foe = G.ai;
    if (T.bot === 'random') { G.botT -= dt; if (G.botT <= 0) { G.botT = 0.3; const a = rng()*7; p.botDir = rng()<0.15?[0,0]:[Math.cos(a),Math.sin(a)]; } return { dir: p.botDir || [0,0], shoot: true, aim: { x: foe.x, y: foe.y } }; }
    G.botT -= dt; if (G.botT <= 0) { G.botT = 0.1; p.strafeT -= 0.1; if (p.strafeT <= 0) { p.strafe *= -1; p.strafeT = 0.8 + rng()*1.2; }
      const th = duelThreat(p, G.bullets.filter(b => b.own === 'ai'), 0.18, null), wp = wallPush(p), base = th ? [th[0]*3, th[1]*3] : steer(p, foe, [180,280], p.strafe);
      p.botDir = norm([base[0] + wp[0]*1.5, base[1] + wp[1]*1.5]); }
    const t_ = Math.hypot(foe.x-p.x, foe.y-p.y)/C_DUEL().bulletSpeed;
    return { dir: p.botDir || [0,0], shoot: true, aim: { x: foe.x, y: foe.y } }; /* 자동 사격과 같은 조건 */
  };
  /* RPG 봇: 가장 가까운 몬스터로 (0.15초마다 판단) */
  T.botRpg = (G, dt) => { const A = G.you; G.botT = (G.botT || 0) - dt; if (G.botT > 0) return A.dir;
    G.botT = 0.15; if (T.bot === 'random') { const a = rng()*7; return [Math.cos(a), Math.sin(a)]; }
    let b = null, bd = 1e9; for (const m of A.mobs) { const d = Math.hypot(m.x-A.x, m.y-A.y); if (d < bd) { bd = d; b = m; } }
    if (!b || bd < 14) return [0,0]; return [(b.x-A.x)/bd, (b.y-A.y)/bd]; };
  /* 레이스 봇 */
  T.botRace = (G) => {
    if (T.bot === 'random') return { steer: Math.sin(G.t*1.7)*0.9, gas: 1 };
    if (T.bot === 'idle') return { steer: 0, gas: 0 };
    const bot = { speedK: 0.9, steerNoise: 0.06, look: 56, line: T.bot === 'wide' ? 0 : 0.8 };
    const off = T.bot === 'wide' ? (i => -RT.opt[i]*0.8) : (i => RT.opt[i]*bot.line);
    return drive(G, G.you, bot, off);
  };
  /* 실행: fast=1 고속 시뮬레이션 / capture=1 프레임 수동 진행(영상 촬영) / 그 외 실시간 */
  T.fastLoop = () => { try { for (let i=0; i<3000 && S.mode!=='end'; i++) update(1/60); if (S.mode==='end') render(); } catch(e) { T.err.push(String(e.stack||e)); } if (S.mode !== 'end') setTimeout(T.fastLoop, 0); };
  T.boot = () => { const bf = buyFood; window.buyFood = i => { const ok = bf(i); if (ok !== false) T.foodSpend += CONFIG.needs.menu[i].cost; return ok; }; /* 식비 측정 */
    if (T.fast) { render(); T.fastLoop(); } else if (!T.capture) requestAnimationFrame(frame); };
})();
