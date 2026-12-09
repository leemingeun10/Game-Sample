/* 2026-12-09 서버 연결 (Cloudflare Workers + D1)
   샘플 번호 S.no: 서버가 생성 순서대로 발급(#00001~). 연결 실패 시 null → "#-----", 순위 등록 안 함.
   S.sample 은 이 기기 안의 기록용 번호로 그대로 둠(뇌 보관 기록 키). */
const NET = {
  base: new URLSearchParams(location.search).get('net') || CONFIG.net.base,
  player(){ let p = store.get('player', null); if (!p) { p = (crypto.randomUUID ? crypto.randomUUID() : 'p' + Math.random().toString(36).slice(2) + Date.now()); store.set('player', p); } return p; },
  async call(path, body){
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), CONFIG.net.timeout * 1000);
      const r = await fetch(this.base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal } : { signal: ac.signal });
      clearTimeout(t); return r.ok ? await r.json() : null;
    } catch (e) { return null; } },
  async steam(){ if (this._sid !== undefined) return this._sid; try { this._sid = window.electronAPI && electronAPI.steamId ? await electronAPI.steamId() : null; } catch (e) { this._sid = null; } return this._sid; },
  async pid(){ const sid = await this.steam(); return sid ? 'steam:' + sid : this.player(); }, /* Steam 앱이면 SteamID, 아니면 기기 무작위 ID */
  async newSample(){ if (window.DEMO_FINAL || (TEST && !/[?&]net=/.test(location.search))) return null; /* 테스트판은 서버에 등록 안 함 */ const r = await this.call('/sample', { player: await this.pid() }); return r && r.id ? r.id : null; },
  async result(no, ending, score, stage, master){ if (!no || (TEST && !/[?&]net=/.test(location.search))) return null; const r = await this.call('/result', { id: no, player: await this.pid(), ending, score, stage, master }); return r ? r.rank : null; },
};
const sno = () => S.no ? String(S.no).padStart(5, '0') : '-----';
function netAssign(cb){ S.no = null; NET.newSample().then(id => { S.no = id; makeEngrave(); if (S.mode !== 'end') saveRun(); if (cb) cb(); }); }
function rankText(rk){ if (!rk) return null; if (rk.label) return rk.label; if (rk.lv11) return `LV 11 · ${rk.place}번째 도착`; return `전체 상위 ${rk.top}%`; }
