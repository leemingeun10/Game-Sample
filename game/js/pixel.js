/* SAMPLE — 공용 픽셀 아트 (2026-12-08)
   Meshy 3D → 모션 → 탑뷰 렌더 → 36px 픽셀 스프라이트. 이미지가 없으면 각 게임은 기존 도형으로 그림. 시트 줄: 아래·오른쪽·왼쪽·위 */
const PIX_LIST = ['hero_walk', 'hero_atk', 'mob_walk', 'ground', 'decor', 'hero_shoot', 'kart'];
const RIMG = {}; let RIMG_OK = 0; PIX_LIST.forEach(k => { const im = new Image(); im.onload = () => { RIMG_OK++; }; im.src = (typeof PIXDATA !== 'undefined' && PIXDATA[k]) || `assets/rpg/${k}.png`; RIMG[k] = im; });
const SPR = 36, DECOR = [[0,1,22,21],[24,1,22,21],[48,0,20,22],[70,2,22,20],[94,4,26,18],[122,4,22,18],[146,2,22,20],[170,0,19,22],[191,0,20,22],[213,1,22,21],[237,1,22,21],[261,0,26,22]];
const rowOf = f => Math.abs(f[0]) > Math.abs(f[1]) ? (f[0] > 0 ? 1 : 2) : (f[1] > 0 ? 0 : 3); /* 시트 줄: 아래·오른쪽·왼쪽·위 */
const AI_TINT = 'sepia(1) saturate(3.5) hue-rotate(-35deg) brightness(0.95)'; /* AI 캐릭터는 붉은 옷 */
function sprite(im, col, row, x, y, flash, alpha, k = 1, tint){ cx.filter = flash ? 'brightness(4)' : tint || 'none'; if (alpha !== undefined) cx.globalAlpha = alpha; const w = SPR*k; cx.drawImage(im, col*SPR, row*SPR, SPR, SPR, Math.round(x - w/2), Math.round(y - w + 4*k), w, w); cx.filter = 'none'; cx.globalAlpha = 1; }
const pixReady = (...ks) => ks.every(k => RIMG[k] && RIMG[k].complete && RIMG[k].naturalWidth);
/* 코드로 만든 픽셀 바닥 타일 (64×64, 2배 픽셀) */
function pixTile(pal, seed, fn){ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); let s = seed; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { g.fillStyle = pal[Math.floor(r()*pal.length)]; g.fillRect(x*2, y*2, 2, 2); } if (fn) fn(g, r); return c; }
const TILE = {
  stone: pixTile(['#171b20', '#1b2026', '#15181c', '#1e242b'], 11, g => { g.fillStyle = '#0e1013'; for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 2); const o = (y/16)%2 ? 16 : 0; for (let x = o; x < 64; x += 32) g.fillRect(x, y, 2, 16); } }), /* 돌 바닥: 닷지 */
  metal: pixTile(['#23272b', '#282c31', '#202428'], 23, g => { g.fillStyle = '#16191c'; for (let k = 0; k < 64; k += 32) { g.fillRect(k, 0, 2, 64); g.fillRect(0, k, 64, 2); } g.fillStyle = '#3a4048'; for (let x = 4; x < 64; x += 22) for (let y = 4; y < 64; y += 22) g.fillRect(x, y, 2, 2); }), /* 철판 바닥: 데스매치 */
};
