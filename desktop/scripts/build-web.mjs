// 게임 폴더(../game) → app/ 로 복사하면서 JS·CSS 압축. 테스트 전용 파일은 빼고, 테스트 로더 줄도 지움.
import fs from 'fs'; import path from 'path'; import { transformSync } from 'esbuild';
const SRC = process.env.GAME_DIR || path.resolve('../game'), OUT = path.resolve('app');
fs.rmSync(OUT, { recursive: true, force: true });
const SKIP = new Set(['dev', 'node_modules', 'index_demo.html']);
let n = 0, before = 0, after = 0;
function walk(rel = '') {
  for (const f of fs.readdirSync(path.join(SRC, rel), { withFileTypes: true })) {
    if (SKIP.has(f.name) || f.name.endsWith('.py') || f.name.startsWith('.')) continue;
    const r = path.join(rel, f.name), src = path.join(SRC, r), dst = path.join(OUT, r);
    if (f.isDirectory()) { walk(r); continue; }
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    let buf = fs.readFileSync(src);
    if (/\.(js|css)$/.test(f.name) && !r.startsWith('vendor')) {
      const code = buf.toString(); before += code.length;
      // 일반 스크립트(전역 공유)라 최상위 이름은 그대로 두고, 공백·주석·지역 변수만 압축
      const out = transformSync(code, { loader: f.name.endsWith('.css') ? 'css' : 'js', minify: true, legalComments: 'none', charset: 'utf8' }).code;
      after += out.length; buf = Buffer.from(out);
    }
    if (f.name === 'index.html') buf = Buffer.from(buf.toString().replace(/^.*dev\/test\.js.*\n/gm, ''));
    fs.writeFileSync(dst, buf); n++;
  }
}
walk();
console.log(`web build: ${n} files, js/css ${(before/1024).toFixed(0)}KB -> ${(after/1024).toFixed(0)}KB`);
