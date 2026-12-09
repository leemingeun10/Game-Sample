/* SAMPLE — 소리: 효과음 9종 + AI 대사음 + 환풍기 (코드 합성) */
let busM = null, busS = null, busA = null; /* 소리 경로: 효과음·환경음 → 전체 음량 */
function buses(){ if (!busM) { busM = actx.createGain(); busM.connect(actx.destination); busS = actx.createGain(); busS.connect(busM); busA = actx.createGain(); busA.connect(busM); applyVolumes(); } }
const sfxOut = () => { buses(); return busS; }, ambOut = () => { buses(); return busA; };
function applyVolumes(){ if (!busM) return; busM.gain.value = SET.master; busS.gain.value = SET.sfx; busA.gain.value = SET.amb; }
let actx = null, humG = null; function audio(){ if (!actx && !BOT) try { actx = new (window.AudioContext||window.webkitAudioContext)(); startHum(); } catch(e){} }
/* ---- 효과음 9종 + AI 대사음 + 박스 안 환풍기 소음 (전부 코드로 합성, 2026-12-07) ----
   압착 crunch() · 경고 알람 alarm() · 굴착기 drillNoise() · 칼 긁기 scrape() · 박스 열기 SFX.open · 먹기 SFX.eat · 해금 SFX.unlock · 승리/패배 SFX.win/lose · 램프 점등 SFX.lamp */
function tone(f, d, o = {}){ if (!actx) return; try { const t0 = actx.currentTime + (o.at || 0), osc = actx.createOscillator(), g = actx.createGain(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t0); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + d);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(o.vol || 0.06, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); osc.connect(g).connect(sfxOut()); osc.start(t0); osc.stop(t0 + d + 0.02); } catch(e){} }
function noise(d, o = {}){ if (!actx) return; try { const n = Math.floor(actx.sampleRate*d), buf = actx.createBuffer(1, n, actx.sampleRate), x = buf.getChannelData(0); for (let i=0;i<n;i++) x[i] = (Math.random()*2-1)*Math.pow(1 - i/n, o.decay || 2);
  const src = actx.createBufferSource(); src.buffer = buf; const f = actx.createBiquadFilter(); f.type = o.ftype || 'bandpass'; f.frequency.value = o.freq || 1000; f.Q.value = o.q || 1; const g = actx.createGain(); g.gain.value = o.vol || 0.3;
  src.connect(f).connect(g).connect(sfxOut()); src.start(actx.currentTime + (o.at || 0)); } catch(e){} }
const SFX = {
  slash(){ noise(0.06, { freq: 2600, q: 0.7, vol: 0.12 }); },                                                       // RPG 칼 휘두름
  hit(){ noise(0.05, { freq: 700, q: 1.2, vol: 0.3 }); tone(160, 0.06, { type: 'square', to: 90, vol: 0.04 }); },     // RPG 타격
  kill(){ tone(520, 0.08, { type: 'triangle', to: 900, vol: 0.05 }); },                                             // RPG 처치
  gear(r){ [660, 880, 1100, 1320].slice(0, r+2).forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.04, at: i*0.06 })); }, // RPG 장비 획득(등급이 높을수록 음이 많음)
  open(){ noise(0.12, { freq: 900, q: 0.8, vol: 0.35 }); tone(420, 0.18, { type: 'triangle', to: 760, vol: 0.05, at: 0.05 }); },               // 박스 열기: 뚜껑 + 올라가는 음
  eat(){ noise(0.08, { freq: 1800, q: 1.5, vol: 0.4 }); noise(0.07, { freq: 1300, q: 1.5, vol: 0.3, at: 0.11 }); },                        // 먹기: 아삭 2번
  unlock(){ [520, 780, 1040].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.035, at: i*0.07 })); noise(0.05, { freq: 3000, vol: 0.15 }); }, // 해금: 상승 3음 + 딸깍
  win(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.06, at: i*0.09 })); },                         // 승리
  lose(){ tone(330, 0.5, { type: 'sawtooth', to: 120, vol: 0.05 }); tone(247, 0.6, { type: 'sawtooth', to: 90, vol: 0.035, at: 0.08 }); }, // 패배: 내려가는 음
  lamp(){ noise(0.03, { freq: 2500, vol: 0.2 }); tone(880, 0.25, { type: 'sine', vol: 0.05, at: 0.03 }); },                               // 램프 점등: 딸깍 + 맑은 음
  blip(){ tone(1250, 0.05, { type: 'square', vol: 0.025 }); tone(1650, 0.05, { type: 'square', vol: 0.025, at: 0.07 }); },               // AI 대사: 삐빅 (목소리 없음)
};
function startHum(){ try { const g = actx.createGain(); g.gain.value = 0; const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
  for (const f of [52, 104.5]) { const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); } lp.connect(g).connect(ambOut()); humG = g; } catch(e){} } /* 박스 안 저음 환풍기 */
