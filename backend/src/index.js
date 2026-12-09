// SAMPLE 백엔드 — Cloudflare Worker + D1
// POST /sample        { player }                         -> { id }        새 샘플 번호 발급
// POST /result        { id, player, ending, score, stage } -> { rank }    결과 등록 + 순위
// GET  /rank?id=123                                       -> { rank }      순위 다시 조회
// rank = { label:"ERROR" } | { top:12.3 } (상위 %) | { place:1, lv11:true }

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });
const ENDINGS = ['E1', 'E2', 'E3', 'E4', 'E5'];
const BW = 500;                                   // 요약표 구간 폭(점)
// 정렬키: LV10 묶음 > 일반, 묶음 안에서는 단계 > 점수 (점수 최대 110,000)
const sortKey = (tier, stage, score) => tier * 1000000 + (tier ? stage * 200000 : 0) + Math.min(score, 199999);

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    try {
      if (req.method === 'POST' && url.pathname === '/sample') return newSample(await req.json(), env);
      if (req.method === 'POST' && url.pathname === '/result') return postResult(await req.json(), env);
      if (req.method === 'GET' && url.pathname === '/rank') return json({ rank: await rankOf(+url.searchParams.get('id'), env) });
      return json({ error: 'not found' }, 404);
    } catch (e) {
      return json({ error: 'server' }, 500);
    }
  },
};

async function newSample(b, env) {
  const player = String(b.player || '').slice(0, 64);
  if (player.length < 8) return json({ error: 'player' }, 400);
  // 같은 플레이어가 1분에 3번 넘게 발급하면 거부 (번호 낭비 방지)
  const recent = await env.DB.prepare('SELECT COUNT(*) n FROM samples WHERE player=? AND created_at>?')
    .bind(player, Date.now() - 60000).first();
  if (recent.n >= 3) return json({ error: 'slow down' }, 429);
  const row = await env.DB.prepare('INSERT INTO samples(player, created_at) VALUES(?, ?) RETURNING id')
    .bind(player, Date.now()).first();
  return json({ id: row.id });
}

async function postResult(b, env) {
  const id = +b.id, ending = String(b.ending);
  if (!ENDINGS.includes(ending)) return json({ error: 'ending' }, 400);
  const row = await env.DB.prepare('SELECT player, ending FROM samples WHERE id=?').bind(id).first();
  if (!row || row.player !== String(b.player)) return json({ error: 'owner' }, 403);
  if (row.ending) return json({ rank: await rankOf(id, env) });          // 이미 등록됨 → 재계산만
  let score = Math.max(0, Math.floor(+b.score || 0));
  if (score > +env.MAX_SCORE) return json({ error: 'score' }, 400);
  const stage = Math.min(3, Math.max(0, Math.floor(+b.stage || 0)));
  if (ending === 'E1') score += 10000;                                    // 생존 보너스는 서버가 더함
  const tier = ending === 'E5' ? 2 : (ending === 'E3' || b.master) ? 1 : 0;
  const now = Date.now();
  const ops = [env.DB.prepare('UPDATE samples SET ending=?, score=?, tier=?, stage=?, finished_at=? WHERE id=?')
    .bind(ending, score, tier, stage, now, id)];
  if (ending !== 'E2' && tier < 2) {   // 순위 대상만 요약표에 +1
    ops.push(env.DB.prepare('INSERT INTO hist(bucket, n) VALUES(?, 1) ON CONFLICT(bucket) DO UPDATE SET n = n + 1')
      .bind(Math.floor(sortKey(tier, stage, score) / BW)));
  }
  if (ending !== 'E2') ops.push(env.DB.prepare("UPDATE stats SET v = v + 1 WHERE k='total'"));
  if (tier === 2) ops.push(env.DB.prepare("UPDATE stats SET v = v + 1 WHERE k='lv11'"));
  await env.DB.batch(ops);             // 한 번에 묶어서 실행 (중간에 끊겨도 반만 기록되지 않음)
  return json({ rank: await rankOf(id, env) });
}

async function rankOf(id, env) {
  const me = await env.DB.prepare('SELECT * FROM samples WHERE id=?').bind(id).first();
  if (!me || !me.ending) return null;
  if (me.ending === 'E2') return { label: 'ERROR' };
  if (me.tier === 2) {   // LV11: 도착 순서
    const r = await env.DB.prepare('SELECT COUNT(*) n FROM samples WHERE tier=2 AND (finished_at<?1 OR (finished_at=?1 AND id<?2))').bind(me.finished_at, me.id).first();
    return { place: r.n + 1, lv11: true };
  }
  // 요약표에서 '나보다 위' 인원 = 내 구간보다 높은 구간 합 + 내 구간 안에서 비례 추정
  // 읽는 행 수가 플레이어 수와 무관 (구간 수 이하, 최대 약 1,100행)
  const key = sortKey(me.tier, me.stage, me.score), b = Math.floor(key / BW);
  const q = await env.DB.prepare(
    `SELECT (SELECT v FROM stats WHERE k='total') total,
            (SELECT COALESCE(SUM(n),0) FROM hist WHERE bucket > ?1) above,
            (SELECT COALESCE(n,0) FROM hist WHERE bucket = ?1) same,
            (SELECT v FROM stats WHERE k='lv11') lv11`).bind(b).first();
  const lv11 = q.lv11;
  const inBucket = Math.max(0, (q.same || 0) - 1) * ((b + 1) * BW - 1 - key) / BW;   // 같은 구간 안 위쪽 비율
  const better = lv11 + q.above + inBucket;
  const top = Math.min(100, Math.max(0.1, Math.round(((better + 1) / q.total) * 1000) / 10));
  return { top };
}
