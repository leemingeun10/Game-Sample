# SAMPLE

박스 안에 갇힌 실험체가 되어, 나를 따라 배우는 AI와 미니게임으로 대결하는 게임입니다.
14일 동안 먹고 자며 버티고, 컴퓨터로 닷지 · 데스매치 · 레이스 · RPG를 AI와 겨룹니다. AI는 플레이어의 움직임을 기록해 따라 하며 레벨이 오르고, 세 게임에서 LV10 AI를 이기면 마지막 테스트와 보스전이 열립니다.

- 기간: 2026.12.05 ~ (1인, 기획·설계 전부, 구현은 Claude와 함께)
- 기술: JavaScript, Three.js, Canvas 2D, Web Audio, Electron, steamworks.js, Cloudflare Workers + D1, Meshy AI(픽셀 스프라이트 제작)

## 폴더
| 폴더 | 내용 |
|---|---|
| `game/` | 게임 본체 (빌드 없이 `index.html`을 열면 실행). `index_demo.html`은 마지막 테스트 직전 상태의 테스트판 |
| `game/dev/test.js` | 헤드리스 봇 플레이 테스트 (주소에 `?test=1&bot=smart&fast=1&seed=1` 등) |
| `desktop/` | Electron 데스크톱(Steam) 빌드. `npm install` → `npm start` / `npm run dist` |
| `backend/` | 랭킹 서버 (Cloudflare Workers + D1). 샘플 번호 발급, 엔딩별 순위 |
| `docs/` | 제작 기획서(버전별 변경 기록), 서버 연결 가이드 |

## 실행
- 웹: `game/index.html` 더블클릭 (또는 아무 정적 서버)
- 데스크톱: `cd desktop && npm install && npm start`

## 구조 메모
- 모든 밸런스 숫자는 `game/js/config.js`(CONFIG) 한 곳에 모여 있습니다.
- 미니게임은 `game/js/games/*.js`에 `GAME_REG`로 등록(make · step · draw)되고, 2D 캔버스 화면이 방 안 모니터의 텍스처로 올라갑니다.
- 소리는 외부 음원 없이 `audio.js`(효과음) · `music.js`(보스전 배경음)에서 코드로 합성합니다.
