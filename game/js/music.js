/* 2026-12-09 배경음(BGM) — 전부 코드로 합성 (저작권 걱정 없음)
   원칙: 튀지 않게. 부드러운 패드 + 낮은 베이스 + 가끔 울리는 플럭. 드럼은 레이스·마지막 테스트·보스만 아주 약하게.
   곡 정보는 CONFIG.bgm, 음량은 설정의 '배경음'(SET.bgm). 같은 곡은 시드가 같아서 매번 같은 선율이 나옴. */
let busB = null, bgmG = null, bgmCur = null, bgmNext = null, bgmStep = 0, bgmT = 0, bgmTimer = null, bgmSwitchAt = 0, bgmPat = null;
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
function bgmBus(){ if (busB || !actx) return; buses(); busB = actx.createGain(); busB.gain.value = SET.bgm; busB.connect(busM); bgmG = actx.createGain(); bgmG.gain.value = 0; bgmG.connect(busB); }
function bgmVol(){ if (busB) busB.gain.value = SET.bgm; }
function bgmPattern(name){ const T = CONFIG.bgm.tracks[name]; let s = T.seed || 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* 16칸 플럭 패턴: -1 쉼표, 그 외엔 화음 구성음 번호 */
  const arp = []; for (let i = 0; i < 16; i++) arp.push(r() < T.arpDensity ? Math.floor(r() * 5) : -1); return { arp }; }
function bgmChord(T, bar){ const c = T.prog[Math.floor(bar / (T.barsPerChord || 1)) % T.prog.length]; const q = c[0] === 'm' ? [0, 3, 7] : c[0] === 's' ? [0, 5, 7] : [0, 4, 7]; return q.map(v => v + c[1] + T.root); }
function bgmVoice(f, t, dur, o){ const osc = actx.createOscillator(), g = actx.createGain(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t); if (o.detune) osc.detune.value = o.detune;
  let node = osc; if (o.lp) { const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; osc.connect(lp); node = lp; }
  const a = o.atk || 0.01, v = o.vol; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, dur - (o.rel || 0.1))); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (o.rel || 0.1));
  node.connect(g).connect(bgmG); osc.start(t); osc.stop(t + dur + (o.rel || 0.1) + 0.05); }
function bgmHat(t, v){ const n = Math.floor(actx.sampleRate * 0.04), b = actx.createBuffer(1, n, actx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = actx.createBufferSource(); s.buffer = b; const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; const g = actx.createGain(); g.gain.value = v; s.connect(hp).connect(g).connect(bgmG); s.start(t); }
function bgmKick(t, v){ const o = actx.createOscillator(), g = actx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g).connect(bgmG); o.start(t); o.stop(t + 0.3); }
function bgmSchedule(){ if (!actx || !bgmCur) return; const T = CONFIG.bgm.tracks[bgmCur], L = CONFIG.bgm.level, sp = 60 / T.bpm / 4;
  while (bgmT < actx.currentTime + 0.2) { const st = bgmStep % 16, bar = Math.floor(bgmStep / 16), ch = bgmChord(T, bar), t = bgmT;
    if (st === 0 && bar % (T.barsPerChord || 1) === 0) { const dur = sp * 16 * (T.barsPerChord || 1); /* 패드: 화음 3음, 천천히 올라왔다 사라짐 */
      ch.forEach(m => { bgmVoice(midiHz(m + 12), t, dur, { type: 'triangle', vol: L.pad, atk: dur * 0.3, rel: dur * 0.35, lp: 900 }); bgmVoice(midiHz(m + 12), t, dur, { type: 'sine', vol: L.pad * 0.7, atk: dur * 0.3, rel: dur * 0.35, detune: 7 }); }); }
    const bassOn = T.bass === 'whole' ? st === 0 : T.bass === 'half' ? st % 8 === 0 : T.bass === 'pulse' ? st % 2 === 0 : st % 4 === 0;
    if (bassOn) bgmVoice(midiHz(ch[0] - 12), t, T.bass === 'pulse' ? sp * 1.6 : sp * (T.bass === 'whole' ? 14 : T.bass === 'half' ? 7 : 3.5), { type: 'sine', vol: L.bass, atk: 0.02, rel: 0.15 });
    const a = bgmPat.arp[st]; if (a >= 0) { const m = ch[a % 3] + 24 + (a >= 3 ? 12 : 0); bgmVoice(midiHz(m), t, sp * 1.5, { type: 'triangle', vol: L.arp, atk: 0.005, rel: 0.35, lp: 2600 }); }
    if (T.kick && (st === 0 || st === 8 || (T.kick > 1 && (st === 4 || st === 12)))) bgmKick(t, L.kick);
    if (T.hat && st % 4 === 2) bgmHat(t, L.hat);
    bgmT += sp; bgmStep++; } }
function bgmStart(name){ bgmCur = name; bgmPat = name ? bgmPattern(name) : null; bgmStep = 0; bgmT = actx.currentTime + 0.05;
  if (name) { bgmG.gain.cancelScheduledValues(actx.currentTime); bgmG.gain.setValueAtTime(0.0001, actx.currentTime); bgmG.gain.linearRampToValueAtTime(1, actx.currentTime + CONFIG.bgm.fadeIn); } }
/* 매 프레임 호출: 지금 깔려야 할 곡으로 부드럽게 바꿈 (끝날 때 페이드아웃 → 다음 곡 페이드인) */
function bgmTick(want, duck){ if (!actx || BOT) return; bgmBus(); if (!bgmTimer) bgmTimer = setInterval(bgmSchedule, 50);
  const now = actx.currentTime;
  if (want !== bgmNext) { bgmNext = want; if (bgmCur) { bgmG.gain.cancelScheduledValues(now); bgmG.gain.setValueAtTime(bgmG.gain.value, now); bgmG.gain.linearRampToValueAtTime(0.0001, now + CONFIG.bgm.fadeOut); bgmSwitchAt = now + CONFIG.bgm.fadeOut; } else bgmSwitchAt = now; }
  if (bgmSwitchAt && now >= bgmSwitchAt) { bgmSwitchAt = 0; bgmStart(bgmNext); }
  if (busB) busB.gain.value = SET.bgm * (duck ? 0.35 : 1); }
function bgmWant(){ /* 2026-12-09 배경음은 보스전만 (나머지 대전·단계는 무음) */
  return S.mode === 'play' && S.game && S.game.kind === 'final' && S.game.phase === 'boss' ? 'boss' : null; }
