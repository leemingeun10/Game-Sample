/* SAMPLE — core */
// ---------------------------------------------------------------------
const TEST = window.TEST || null; /* 테스트 모드: dev/test.js가 있을 때만 (출시 빌드에는 없음) */
const BOT = TEST && TEST.bot, FAST = !!(TEST && TEST.fast), GOD = !!(TEST && TEST.god), GOD_CAP = 120;
let seed = +((TEST && TEST.seed) || Date.now() % 1e9);
function rng(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function gauss(){ return Math.sqrt(-2*Math.log(rng()+1e-9))*Math.cos(2*Math.PI*rng()); }
const lerp = (a,b,t)=>a+(b-a)*t, clamp = (v,a,b)=>Math.max(a,Math.min(b,v)), pick = r => lerp(r[0], r[1], rng());
const LOG = TEST ? TEST.log : null; /* 테스트 기록 */
const GAMES = ['dodge', 'duel', 'race', 'rpg']; // 미니게임 순서 (각 게임 파일이 GAME_REG에 등록)
const GAME_REG = {}; /* 게임 등록부: { make, step, draw, idle, intro } */
const TOTAL = CONFIG.run.days * CONFIG.run.gamesPerDay;
function freshInv(){ const all = (TEST && TEST.hacksAll) ? Object.fromEntries(CONFIG.hacks.map(h => [h.id, true])) : {}; return { part: 0, core: 0, term: !!(TEST && TEST.hacksAll), hacks: {}, installed: { ...all }, dolls: 0, pictures: 0, boxes: 0, dry: 0, knife: 0, cut: false, planRead: false, got: {} }; } // 보유 아이템 (hacks=all: 테스트용 전부 설치)
function freshLib(){ const o = {}; for (const k of GAMES) o[k] = { lv: clamp(+((TEST && TEST.lv)||1),1,10), moves: [], id: 0, best: {} }; return o; } // lv: 테스트용 시작 레벨
const S = { sample: 427, sel: (TEST && GAMES.includes(TEST.game)) ? TEST.game : 'dodge', lib: freshLib(), g: 0, slot: 0, util: CONFIG.util.start, credit: 0, wins: 0, losses: 0,
  food: CONFIG.needs.food.start, sleep: CONFIG.needs.sleep.start, meals: 0, sleeps: 0, clock: 0, tablet: false, inv: freshInv(),
  mode: 'intro', timer: 0, game: null, out: false }; // g = 대전 수, slot = 지난 6시간 단위(대전·수면 모두)
const store = { get(k, d){ try { const v = localStorage.getItem('sample_' + k); return v === null ? d : JSON.parse(v); } catch(e) { return d; } }, set(k, v){ try { localStorage.setItem('sample_' + k, JSON.stringify(v)); } catch(e){} } }; /* 이 기기에 남는 기록 */
S.sample = store.get('counter', CONFIG.sampleStart - 1) + 1; if (TEST && TEST.sample) S.sample = +TEST.sample; /* 샘플 번호: '새로 시작'할 때 기기에 기록(서버 연결 전) */
const SET = Object.assign({ master: 0.8, sfx: 1, amb: 1, bgm: 0.6, shake: true }, store.get('settings', {})); /* 설정 */
function dayOf(g){ return Math.floor(g / CONFIG.run.gamesPerDay) + 1; }
function hourOf(g){ return (CONFIG.run.startHour + (g % CONFIG.run.gamesPerDay) * CONFIG.run.hoursPerGame) % 24; }

// ---------------- 입력 ----------------
const rawKeys = {}, pressed = {}; let keys = {}; // keys = 게임이 읽는 입력(지연 반영), rawKeys = 실제 입력
addEventListener('keydown', e=>{ audio(); const k = e.key.toLowerCase(); if (!rawKeys[k]) pressed[k] = true; rawKeys[k] = true;
  if (e.key === ' ' || k.startsWith('arrow')) e.preventDefault();
  if (S.tablet) { if (k === 'escape' || k === 't') closeTablet(); return; }
  if (k === 'escape') { togglePause(); return; } if (S.paused || S.mode === 'title') return;
  if (S.pc && k === 'escape') closePC(); }); /* 2026-12-08 게임 밖 조작은 클릭/터치만 */
addEventListener('keyup', e=>{ rawKeys[e.key.toLowerCase()] = false; });
let touch = null, mouseDown = false, mouseNDC = null, rawTouch = null, rawMouseDown = false, rawNDC = null;
addEventListener('mousemove', e=>{ rawNDC = [e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1]; });
/* 마지막 테스트: 단계 사이 준비 화면에서 클릭하면 시작 */
function finalReadyClick(){ const G = S.game; if (G && G.kind === 'final' && !G.ready) { G.ready = true; SFX.blip && SFX.blip(); } }
addEventListener('mousedown', e=>{ audio(); if (e.button === 0 && e.target.tagName !== 'BUTTON' && !S.tablet && !S.pc) { rawMouseDown = true; if (S.mode !== 'play') roomClick(e.clientX, e.clientY); else finalReadyClick(); } });
addEventListener('mouseup', e=>{ if (e.button === 0) rawMouseDown = false; });
addEventListener('contextmenu', e=> { if (S.mode === 'play') e.preventDefault(); });
addEventListener('touchstart', e=>{ audio(); if (e.target.tagName==='BUTTON' || S.tablet) return; const t=e.touches[0]; if (S.mode === 'play') finalReadyClick();
  rawTouch = {sx:t.clientX, sy:t.clientY, dx:0, dy:0, low: t.clientY > innerHeight*0.55}; if (S.mode!=='play' && !S.pc) roomClick(t.clientX, t.clientY); },{passive:true});
addEventListener('touchmove', e=>{ if(!rawTouch) return; const t=e.touches[0]; rawTouch.dx=t.clientX-rawTouch.sx; rawTouch.dy=t.clientY-rawTouch.sy; },{passive:true});
addEventListener('touchend', e=>{ if (!e.touches.length) rawTouch=null; });
const inputHist = [];
function inputDelay(){ const F = CONFIG.needs.food; return S.food < F.debuffBelow ? (F.debuffBelow - S.food)/F.debuffBelow * F.maxDelay : 0; }
function applyInput(dt){ // 식량이 낮으면 입력을 그만큼 늦게 게임에 전달
  S.clock += dt; inputHist.push({ t: S.clock, k: { ...rawKeys }, m: rawMouseDown, tc: rawTouch ? { ...rawTouch } : null, n: rawNDC });
  const target = S.clock - inputDelay(); while (inputHist.length > 2 && inputHist[1].t <= target) inputHist.shift();
  const h = inputHist[0]; keys = h.k; mouseDown = h.m; touch = h.tc; mouseNDC = h.n; }
function takePress(...ks){ let r = false; for (const k of ks) if (pressed[k]) { r = true; pressed[k] = false; } return r; }

// ---------------- 2D 화면 ----------------
const cvs = document.createElement('canvas'); cvs.width = 640; cvs.height = 480; const cx = cvs.getContext('2d');
function grid(x0,y0,w,h,col='#0f2a1c'){ cx.fillStyle='#050807'; cx.fillRect(x0,y0,w,h); cx.strokeStyle=col; cx.lineWidth=1;
  for (let x=x0;x<=x0+w;x+=40){ cx.beginPath(); cx.moveTo(x,y0); cx.lineTo(x,y0+h); cx.stroke(); }
  for (let y=y0;y<=y0+h;y+=40){ cx.beginPath(); cx.moveTo(x0,y); cx.lineTo(x0+w,y); cx.stroke(); }
  cx.strokeStyle='#3a3a3a'; cx.strokeRect(x0+0.5,y0+0.5,w-1,h-1); }
function dot(x,y,r,c){ cx.fillStyle=c; cx.beginPath(); cx.arc(x,y,r,0,7); cx.fill(); }
function label(t,x,y,c,align='left',size=15){ cx.fillStyle=c; cx.font=`${size}px monospace`; cx.textAlign=align; cx.fillText(t,x,y); cx.textAlign='left'; }
function header(G, status, statusCol, recCount){
  label(`${G.t.toFixed(1)}s`, 320, 22, '#ddd', 'center');
  label(`기록된 당신의 동작 ${recCount}개`, 12, 22, '#9dffb8');
  label(status, 628, 22, statusCol, 'right');
  if (G.sudden) label('SUDDEN DEATH', 320, 44, '#ff3b2f', 'center');
}
function drawIdle(){ grid(0,0,640,480); const C = CONFIG[S.sel];
  if (!S.lib[S.sel]) S.sel = GAMES[0]; label(`${C.name} — AI LV ${S.lib[S.sel].lv}${S.lib[S.sel].lv>=10?' MASTER':''}`, 320, 220, '#9dffb8', 'center', 22);
  label(GAME_REG[S.sel].idle, 320, 256, '#889', 'center');
  label('SPACE / TOUCH', 320, 290, '#557', 'center'); }

