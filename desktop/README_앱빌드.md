# SAMPLE 데스크톱 앱 빌드 (Electron)
작성 2026-12-09 · v1.0

## 폴더 구조
- `../game` : 게임 원본(수정은 항상 여기서)
- `main.js` : 창 만들기, F11 전체화면, Steam 연결, 종료
- `preload.js` : 게임이 쓸 수 있는 기능(종료, SteamID)만 열어 줌
- `scripts/build-web.mjs` : game → app/ 복사 + JS·CSS 압축, 테스트 파일 제외
- `steam_appid.txt` : 지금은 480(Valve 테스트용). **Steamworks에서 받은 내 App ID로 바꿀 것**

## 빌드 (Windows)
```
npm install
npm start          # 바로 실행해서 확인
npm run dist       # dist/SAMPLE-1.0.0-win.zip + dist/win-unpacked/SAMPLE.exe
```
- game 폴더가 다른 곳에 있으면: `set GAME_DIR=C:\경로\game` 후 실행

## 코드 보호
- JS·CSS 압축(공백·주석 제거, 지역 변수 이름 축약) + asar(한 파일로 묶음)
- 테스트 전용 파일(dev/test.js)과 로더 줄은 빌드에서 빠짐
- 앱에서는 개발자 도구(F12)가 꺼짐

## Steam 연결
- Steam이 켜져 있으면 SteamID를 랭킹 플레이어 ID로 사용(`steam:7656...`), 아니면 기기 무작위 ID
- 오버레이(Shift+Tab) 활성화됨
- App ID를 받으면 `steam_appid.txt` 만 바꾸고 다시 빌드
