// 게임 쪽 연결 코드 (아직 게임에 넣지 않음 — 승인 후 js/net.js 로 추가)
// 서버가 안 되면 번호 "#-----", 순위 없음으로 조용히 넘어간다.
const NET = {
  base: 'https://sample-api.<내계정>.workers.dev',   // 배포 후 나온 주소로 교체
  player() {
    let p = localStorage.getItem('sample_player');
    if (!p) { p = crypto.randomUUID(); localStorage.setItem('sample_player', p); }
    return p;   // Steam 연동 후에는 SteamID 로 바꿈
  },
  async call(path, body) {
    try {
      const r = await fetch(this.base + path, body ? {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      } : undefined);
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  },
  // 새 샘플 생성 시: S.no = await NET.newSample();
  async newSample() {
    const r = await this.call('/sample', { player: this.player() });
    return r ? r.id : null;
  },
  // 엔딩 시: const rank = await NET.result(S.no, 'E4', score, stage, master);
  async result(id, ending, score, stage, master) {
    if (!id) return null;
    const r = await this.call('/result', { id, player: this.player(), ending, score, stage, master });
    return r ? r.rank : null;
  },
  label(id) { return id ? '#' + String(id).padStart(5, '0') : '#-----'; },
  rankText(rank) {
    if (!rank) return '';
    if (rank.label) return rank.label;                 // 탈출: ERROR
    if (rank.lv11) return 'LV 11 · ' + rank.place + '번째 도착';
    return '상위 ' + rank.top + '%';
  },
};
