-- SAMPLE 랭킹 DB (Cloudflare D1 / SQLite)
-- id 가 곧 샘플 번호. AUTOINCREMENT 라 지워져도 번호가 재사용되지 않음.
CREATE TABLE IF NOT EXISTS samples (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  player      TEXT NOT NULL,            -- 기기 토큰 또는 SteamID
  created_at  INTEGER NOT NULL,         -- 발급 시각(ms)
  ending      TEXT,                     -- E1~E5, NULL = 진행 중
  score       INTEGER DEFAULT 0,        -- E1 은 서버가 +10000 해서 저장
  tier        INTEGER DEFAULT 0,        -- 0 일반, 1 LV10(마스터3 달성/E3), 2 LV11(E5)
  stage       INTEGER DEFAULT 0,        -- 마지막 테스트 도달 단계 0~3
  finished_at INTEGER                   -- 결과 등록 시각(ms) = LV11 도착 순서
);
CREATE INDEX IF NOT EXISTS idx_lv11 ON samples(finished_at) WHERE tier = 2;
CREATE INDEX IF NOT EXISTS idx_player ON samples(player);

-- v1.1 순위용 요약표: 점수 구간(500점)별 인원 수. 순위 계산은 이 표만 읽음.
CREATE TABLE IF NOT EXISTS hist (
  bucket INTEGER PRIMARY KEY,   -- floor(정렬키 / 500)
  n      INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS stats (k TEXT PRIMARY KEY, v INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO stats(k, v) VALUES('total', 0), ('lv11', 0);
