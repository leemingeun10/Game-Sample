# SAMPLE 백엔드 연결 가이드 (Cloudflare Workers + D1, 무료)
작성 2026-12-09 · v1.1 (순위 계산을 요약표 방식으로 변경)

## 0. 준비물
- Node.js 20 이상 (https://nodejs.org → LTS 설치). 터미널에서 `node -v` 로 확인.
- 이 폴더(sample_backend) 전체.
- 이메일 1개. **신용카드 필요 없음.**

## 1. Cloudflare 가입 (5분)
1. https://dash.cloudflare.com/sign-up 접속 → 이메일·비밀번호 입력 → 가입.
2. 받은 메일의 인증 링크 클릭.
3. 대시보드 왼쪽 메뉴 **Workers & Pages** 클릭 → 처음이면 하위 도메인 이름을 정하라고 함.
   - 예: `sample-game` → 서버 주소가 `https://sample-api.sample-game.workers.dev` 가 됨.
4. 요금제는 손대지 말고 **Free** 그대로 둠.

## 2. 내 PC에 도구 설치 + 로그인
이 폴더에서 터미널을 열고:
```
npm install -g wrangler
wrangler login
```
- 브라우저가 열리면 **Allow** 클릭. 터미널에 "Successfully logged in" 이 나오면 끝.

## 3. 데이터베이스 만들기
```
wrangler d1 create sample-db
```
- 출력에 나오는 `database_id = "xxxx-..."` 값을 복사해서 `wrangler.toml` 의 해당 줄에 붙여넣기.

표 만들기 (원격 DB에 적용):
```
wrangler d1 execute sample-db --remote --file=schema.sql
```

## 4. 내 PC에서 먼저 테스트
```
wrangler d1 execute sample-db --local --file=schema.sql
wrangler dev
```
- `http://localhost:8787` 에서 서버가 돔. 다른 터미널에서:
```
curl -X POST localhost:8787/sample -H "Content-Type: application/json" -d "{\"player\":\"test-player-1\"}"
```
- `{"id":1}` 이 오면 정상. (Windows PowerShell 은 `curl.exe` 로 입력)

## 5. 배포 (인터넷에 올리기)
```
wrangler deploy
```
- 마지막 줄에 나오는 `https://sample-api.<하위도메인>.workers.dev` 가 서버 주소.
- 이 주소를 `client_net.js` 의 `base` 에 넣으면 게임이 연결됨.

## 6. 운영 중 확인
- 데이터 보기: `wrangler d1 execute sample-db --remote --command="SELECT * FROM samples ORDER BY id DESC LIMIT 20"`
- 실시간 로그: `wrangler tail`
- 대시보드 → Workers & Pages → sample-api → Metrics 에서 하루 요청 수 확인.

## 7. API 요약
| 요청 | 보내는 값 | 받는 값 | 언제 |
|---|---|---|---|
| POST /sample | player | id (샘플 번호) | 새 샘플 생성 |
| POST /result | id, player, ending, score, stage, master | rank | 엔딩 도달 |
| GET /rank?id= | - | rank | 결과 다시 보기 |

rank 형식: `{label:"ERROR"}` 탈출 / `{top:12.3}` 상위 % / `{place:1, lv11:true}` LV11 도착 순서.

## 8. 서버가 하는 일
- 번호: DB 자동 증가값을 그대로 씀 → 겹치지 않고 지워져도 재사용 안 됨. 표시는 `#00001`.
- 생존 E1: 서버가 점수 +10,000.
- 순위 순서: LV11(도착 순) > LV10 묶음(마지막 테스트 단계 → 점수) > 일반(점수). 탈출은 제외.
- 부정 방지 1차: 점수 상한 100,000 / 남의 번호로 등록 불가 / 한 플레이어 1분 3회 발급 제한 / 결과는 한 번만 등록.
- 순위 %는 **등록하는 순간의 값**. 나중에 다시 보면 `/rank` 로 새로 계산.

## 9. Steam 붙일 때 (보류 — 2026-12-14 Steam 출시 계획 보류, 참고용으로 남김)
- 게임을 Electron 으로 감싸고 `steamworks.js` 로 SteamID·인증 티켓을 받음.
- 지금 `player` 는 기기마다 무작위 ID → Steam 연동 후 SteamID 로 교체.
- 티켓 검증(진짜 Steam 계정인지)은 Steamworks 가입 후 받는 **Publisher Web API 키**가 필요. 키는 `wrangler secret put STEAM_KEY` 로 넣고 코드에 검증 단계를 추가하면 됨(가입 후 추가 작업).

## 10. 무료 한도와 주의점
- Workers 무료: 하루 요청 100,000회. 한 판 = 요청 2회라서 하루 5만 판까지.
- D1 무료: 하루 쓰기 100,000행, 하루 읽기 500만 행, DB 500MB.
- 순위 %는 결과 전체를 세지 않고 **점수 구간(500점)별 인원 요약표**만 읽음.
  - 1회 계산 ≈ 200행 읽기 (구간 수만큼, 최대 약 1,100행) → 플레이어가 100만 명이어도 똑같음.
  - 오차: 2만 판 시뮬에서 정확한 값과 최대 0.3%p 차이.
  - 한 판 ≈ 쓰기 7행 → 하루 약 1만 판 이상 가능. 넘으면 그날만 "#-----"로 진행.
