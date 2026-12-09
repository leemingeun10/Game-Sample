/* SAMPLE — 설정: 모든 수치는 여기에만 */
// =====================================================================
// CONFIG — 모든 수치는 여기에만. [초안] = 플레이테스트 전 수치
// =====================================================================
const CONFIG = {
  run:   { days: 14, gamesPerDay: 4, hoursPerGame: 6, startHour: 6 },
  util:  { start: 100, max: 100, win: 10, lose: -25 },              // 2026-12-07 패배 −35 → −25 (10일 생존 0% 분석 결과)
  credit:{ win: 100 },                                              // [초안]
  score: { perGame: 100, perWin: 50, perDay: 200, perfectBonus: 2000 }, // [초안]
  rankTable: [[12000,1],[9000,5],[7000,12],[5000,25],[3500,40],[2200,60],[1200,80],[0,95]],
  // 공통 규칙: 플레이어와 AI가 같은 조건으로 나란히 플레이, 먼저 실패하는 쪽이 패배.
  // maxTime 이후 서든데스(무승부 없음). 동시 실패 = 플레이어 패배 [초안]
  // AI 레벨: 게임별로 따로 관리. 그 게임에서 플레이어가 이길 때마다 +1, LV10 = 마스터(이후 유지)
  // ---------------- 닷지 ----------------
  dodge: {
    name: '닷지',
    playerSpeed: 170, playerR: 5, bulletR: 3, nearDist: 70,
    maxTime: 60, suddenDeath: { spawnMul: 2.0, speedMul: 1.2 },
    spawnInterval: { start: 0.45, end: 0.07 }, bulletSpeed: { start: 80, end: 200 }, rampTime: 50, aimRatio: 0.5,
    // 탄막은 양쪽 완전 동일. 조준탄은 플레이어·AI를 번갈아 노림
    // reaction 반응 지연(초) / decide 판단 주기(초) / mistake 실수 확률 / mimic 동작 재현 확률 / look 미래 예측(초). 이동 속도는 플레이어와 동일
    levels: [
      { reaction:0.70, decide:0.35, mistake:0.55,  mimic:0.00 },            // LV1 누가 봐도 멍청함
      { reaction:0.62, decide:0.32, mistake:0.45,  mimic:0.20 },            // LV2
      { reaction:0.55, decide:0.28, mistake:0.35,  mimic:0.30 },            // LV3
      { reaction:0.40, decide:0.20, mistake:0.20,  mimic:0.45 },            // LV4 급성장 시작
      { reaction:0.30, decide:0.16, mistake:0.10,  mimic:0.50 },            // LV5
      { reaction:0.24, decide:0.13, mistake:0.06,  mimic:0.50 },            // LV6
      { reaction:0.19, decide:0.11, mistake:0.03,  mimic:0.45 },            // LV7
      { reaction:0.14, decide:0.08, mistake:0.015, mimic:0.40 },            // LV8
      { reaction:0.10, decide:0.06, mistake:0.00,  mimic:0.35, look:0.10 }, // LV9
      { reaction:0.00, decide:0.02, mistake:0.00,  mimic:0.30, look:0.80 }, // LV10 마스터: 서든데스까지 버팀
    ],
    liveDelay: 8, moveMatchDeg: 60, moveHold: 0.30, moveLibMax: Infinity, safeDist: 6, agreeMin: 0.2,
    trail: { lv1: 0.60, lv10: 0.10 },   // AI 잔상 길이(초) [시험]
  },
  // ---------------- RPG (2026-12-08): 30초 사냥 → 5초 자동 결투 ----------------
  rpg: {
    name: 'RPG',
    huntTime: 30, fightTime: 5, fightEvery: 0.5,          // 사냥(초), 결투(초), 결투 공격 간격(초)
    speed: 120, reach: 24, swingEvery: 0.45,              // 이동 속도, 칼 사거리(px), 자동 공격 간격(초)
    base: { atk: 6, hp: 40 }, perLv: { atk: 2, def: 1, hp: 8 },
    xp: { base: 3, step: 2 },                             // 다음 레벨까지 처치 수 = 3 + 2×(LV-1)
    mob: { hp: 8, grow: 1.0, speed: 38, aggro: 70, dmg: 6, hitEvery: 0.7 }, // grow: 30초 동안 체력 ×(1+grow)
    startMobs: 10, maxMobs: 14, spawnEvery: 0.5, respawn: 2.0,
    dropRate: 0.20, rarity: [0.50, 0.30, 0.18, 0.02], gearVal: [2, 4, 7, 12], // 비공개: 드랍 20%, 일반/고급/희귀/전설
    routeMax: 8,                                          // AI가 기억하는 당신의 동선 수
    // decide 판단 주기(초) / mistake 엉뚱한 방향 확률 / mimic 당신 동선 재현 확률 / gearSense 빈 장비 구역 선호 / cluster 몰려 있는 몬스터 선호
    levels: [
      { decide:0.80, mistake:0.70, mimic:0.00, gearSense:0.0, cluster:0.0 }, { decide:0.65, mistake:0.55, mimic:0.15, gearSense:0.0, cluster:0.0 },
      { decide:0.50, mistake:0.40, mimic:0.25, gearSense:0.1, cluster:0.0 }, { decide:0.38, mistake:0.28, mimic:0.35, gearSense:0.2, cluster:0.2 },
      { decide:0.30, mistake:0.18, mimic:0.40, gearSense:0.3, cluster:0.4 }, { decide:0.24, mistake:0.10, mimic:0.45, gearSense:0.5, cluster:0.6 },
      { decide:0.18, mistake:0.06, mimic:0.45, gearSense:0.6, cluster:0.8 }, { decide:0.14, mistake:0.03, mimic:0.45, gearSense:0.8, cluster:1.0 },
      { decide:0.10, mistake:0.01, mimic:0.40, gearSense:1.0, cluster:1.2 }, { decide:0.06, mistake:0.00, mimic:0.35, gearSense:1.0, cluster:1.5 },
    ],
  },
  // ---------------- 탑다운 데스매치 ----------------
  duel: {
    name: '데스매치',
    speed: 160, r: 8,                                   // 이동 속도 px/s (플레이어 = AI), 몸통 반지름
    bulletSpeed: 420, bulletR: 3, cooldown: 0.35, hp: 3, // 사격: 플레이어는 마우스 커서 방향(좌클릭 시 무조건 발사, 예측 사격 가능), 0.35초마다 1발, 3번 맞으면 패배. 폰은 자동 조준
    maxTime: 60, suddenDeath: { bulletMul: 1.2 },        // 60초 후 서든데스: 양쪽 체력 1(다음 한 발로 승부), 탄속 1.2배
    // 엄폐물 맵(경기장 기준 x,y,w,h, 점대칭). AI 레벨이 오를수록 복잡해짐. 통로 최소 54px(몸 지름의 3배 이상), 이동 가능 면적 86% 이상
    maps: [[[280, 182, 40, 40]], [[280, 182, 40, 40], [120, 90, 24, 90], [456, 224, 24, 90]], [[280, 182, 40, 40], [120, 90, 24, 90], [456, 224, 24, 90], [150, 300, 90, 22], [360, 82, 90, 22]], [[280, 182, 40, 40], [120, 90, 24, 90], [456, 224, 24, 90], [150, 300, 90, 22], [360, 82, 90, 22], [214, 30, 22, 56], [364, 318, 22, 56]], [[280, 182, 40, 40], [120, 90, 24, 90], [456, 224, 24, 90], [150, 300, 90, 22], [360, 82, 90, 22], [214, 30, 22, 56], [364, 318, 22, 56], [40, 250, 56, 20], [504, 134, 56, 20], [206, 196, 20, 44], [374, 164, 20, 44]]],
    mapByLevel: [0,0,1,1,2,2,3,3,4,4],   // LV1~10 → 맵 번호
    nearDist: 60,
    // reaction 반응 지연 / decide 판단 주기 / mistake 실수 / mimic 동작 재현 / look 미래 예측(초)
    // aimNoise 조준 오차(도) / lead 예측 사격 비율(0=현재 위치, 1=완전 예측, 현재 전 레벨 0: AI는 예측 사격 안 함) / patience 좋은 각이 나올 때까지 기다렸다 쏘는 정도 / range 선호 거리(px)
    levels: [
      { reaction:0.60, decide:0.30, mistake:0.45, mimic:0.00, aimNoise:30, patience:0.0, lead:0, range:[60,420] },  // LV1 누가 봐도 멍청함
      { reaction:0.52, decide:0.27, mistake:0.36, mimic:0.20, aimNoise:24, patience:0.0, lead:0, range:[90,380] },  // LV2
      { reaction:0.45, decide:0.24, mistake:0.28, mimic:0.30, aimNoise:18, patience:0.1, lead:0, range:[120,340] }, // LV3
      { reaction:0.34, decide:0.18, mistake:0.16, mimic:0.45, aimNoise:12, patience:0.3, lead:0, range:[150,320] }, // LV4 급성장 시작
      { reaction:0.27, decide:0.15, mistake:0.10, mimic:0.50, aimNoise:8,  patience:0.4, lead:0, range:[160,300] }, // LV5
      { reaction:0.22, decide:0.12, mistake:0.06, mimic:0.50, aimNoise:5,  patience:0.5, lead:0, range:[170,290] }, // LV6
      { reaction:0.17, decide:0.10, mistake:0.03, mimic:0.45, aimNoise:3,  patience:0.6, lead:0, range:[180,280] }, // LV7
      { reaction:0.13, decide:0.08, mistake:0.015,mimic:0.40, aimNoise:2,  patience:0.7, lead:0, range:[190,280] }, // LV8
      { reaction:0.10, decide:0.07, mistake:0.008,mimic:0.35, aimNoise:2,  patience:0.75, lead:0, range:[200,280] }, // LV9
      { reaction:0.00, decide:0.03, mistake:0.00, mimic:0.30, aimNoise:0,  patience:0.9, lead:0, range:[210,280], look:0.55 }, // LV10 마스터
    ],
    liveDelay: 8, moveMatchDeg: 60, moveHold: 0.30, safeDist: 6, agreeMin: 0.2,
  },
  // ---------------- 탑다운 레이스 ----------------
  race: {
    name: '레이스',
    laps: 3, maxTime: 75,                                 // 3바퀴 먼저 완주하면 승리. 75초가 지나면 더 멀리 간 쪽이 승리(무승부 없음)
    track: [[70,300],[70,110],[120,50],[210,55],[250,120],[250,190],[300,230],[360,200],[370,120],[420,60],[510,60],[545,120],[530,200],[470,240],[478,292],[535,318],[515,358],[400,362],[260,355],[150,352]], // 아래쪽을 18px 올림(경기장 끝에 걸려 차가 박히던 문제, 2026-12-06)
    width: 54,                                            // 도로 폭 px (한 바퀴 약 1800px)
    car: { maxSpeed: 220, accel: 250, brake: 420, drag: 0.35, steer: 3.1, grip: 9, r: 8 }, // 양쪽 차 성능 동일
    grass: { maxSpeedMul: 0.45, drag: 2.2 },              // 도로 밖(잔디)
    aLat: 430,                                            // 코너 한계 원심가속도 → 코너 최고 속도 계산
    sectors: 40,                                          // 라인 기록 단위(트랙을 40구간으로 나눔)
    gates: 4,                                             // 체크포인트 수(0번 = 출발선). 순서대로 모두 지나야 한 바퀴 인정
    // recover: 벽·잔디에 박혀 멈췄을 때 회복 — LV1~3 없음 / LV4~6 천천히(1.2초 후 느리게 후진) / LV7~10 바로(0.25초 후 빠르게 후진)
    recover: [null,null,null,{wait:1.2,back:0.9,power:0.5},{wait:1.2,back:0.9,power:0.5},{wait:1.2,back:0.9,power:0.5},{wait:0.25,back:0.45,power:1},{wait:0.25,back:0.45,power:1},{wait:0.25,back:0.45,power:1},{wait:0.25,back:0.45,power:1}],
    // speedK 코너 속도 활용률 / steerNoise 조향 흔들림 / mistake 초당 실수(코너 과속·조향 늦음) / look 앞을 보는 거리(px) / line 최적 라인 활용(0=도로 중앙) / mimic 내 라인 재현
    levels: [
      { speedK:0.55, steerNoise:0.45, mistake:0.30, look:26, line:0.0, mimic:0.00 }, // LV1 누가 봐도 멍청함 (벽에 박히면 회복 못 함: LV1~3)
      { speedK:0.60, steerNoise:0.38, mistake:0.25, look:27, line:0.1, mimic:0.30 }, // LV2
      { speedK:0.65, steerNoise:0.30, mistake:0.20, look:28, line:0.2, mimic:0.40 }, // LV3
      { speedK:0.72, steerNoise:0.20, mistake:0.13, look:30, line:0.35, mimic:0.55 }, // LV4 급성장 시작
      { speedK:0.78, steerNoise:0.14, mistake:0.09, look:32, line:0.5, mimic:0.60 }, // LV5
      { speedK:0.83, steerNoise:0.10, mistake:0.06, look:34, line:0.6, mimic:0.60 }, // LV6
      { speedK:0.87, steerNoise:0.07, mistake:0.04, look:36, line:0.7, mimic:0.60 }, // LV7
      { speedK:0.91, steerNoise:0.05, mistake:0.025,look:37, line:0.8, mimic:0.55 }, // LV8
      { speedK:0.95, steerNoise:0.03, mistake:0.012,look:38, line:0.9, mimic:0.50 }, // LV9
      { speedK:1.00, steerNoise:0.01, mistake:0.00, look:40, line:1.0, mimic:0.45 }, // LV10 마스터
    ],
  },
  // ---------------- 생활 욕구 (식량·수면) ----------------
  // 6시간이 지날 때마다 줄어듦. 낮아지면 디버프: 식량 → 조작 입력이 늦게 반영됨 / 수면 → 화면 화질 저하·눈 감김
  needs: {
    food:  { start: 80, perSlot: -15, sleepSlot: -10, debuffBelow: 50, maxDelay: 0.22 }, // maxDelay: 식량 0일 때 입력 지연(초) [초안]
    sleep: { start: 80, perSlot: -12, restore: 100, debuffBelow: 50, maxPixel: 6, blinkBelow: 25 }, // maxPixel: 수면 0일 때 화면 픽셀 크기 배율
    sleepUtil: -10,                                        // 잠자는 동안 학습 데이터가 없으므로 쓸모 -10 → 잔 만큼 한 판은 이겨야 함(승리 +10) [초안]
    // 음식은 책상(컴퓨터 앞)에 놓이고, 클릭할 때마다 1/4씩 먹으며 식량이 오름. 가격 2배 적용(2026-12-06)
    menu: [ { name: '영양 바', cost: 40, food: 20, size: [0.12,0.025,0.035], color: 0x8a6a3a },
            { name: '도시락', cost: 100, food: 60, size: [0.16,0.045,0.09], color: 0xc9a46a },
            { name: '정찬', cost: 200, food: 100, size: [0.2,0.06,0.11], color: 0xd9a050 } ], // 2026-12-07 조정: 정찬 300→200, 도시락 160→100, 영양 바 60/+25→40/+20 (식비가 수입의 54.5% → 목표 30%대)
  },
  // ---------------- 미스터리 박스 · 해킹 툴 · 진열품 ----------------
  box: {
    price: 250, pity: 2,                                   // 필요한 탈출 아이템 없이 2번 연속이면 다음은 확정 [초안]
    weights: { part: 30, core: 10, hack: 20, doll: 20, picture: 20, knife: 10 }, // 내용물 가중치 [초안] (2026-12-07 칼 추가. 칼은 1개만, 인형을 가른 뒤엔 인형 대신 그림)
    // 탈출 = 코어 1 + 부품 1 조립. 시뮬레이션: 평균 4.3개(약 1,080CR), 90% 6개 이내(1,500CR)
  },
  // 해킹 툴: 박스에서 '해킹 툴'이 나오면 아직 없는 것 중 하나를 골라 받음 → 잠긴 단말 → 단말 클릭 → 100CR로 해금하면 영구 작동 (2026-12-07 변경)
  final: {                                               // 2026-12-09 마지막 테스트 [초안]
    prepCredit: 500,                                     // 조건 달성 시 준비 지원금
    lives: 3, lv: [10, 10, 10],                          // 2026-12-09 모든 단계 AI LV10 (당신의 움직임을 배운 마스터)
    plHpMul: 0.5,                                        // 보스전 플레이어 체력 배율                                // 목숨, 1·2단계 AI 고정 레벨
    env1: { rate: 1.6, speed: 120 },                     // 1단계 불꽃탄: 초당 개수, 속도
    env2: { rate: 2.8, speed: 110, slow: 0.25 },         // 2단계 불꽃탄 + 맞으면 속도 ×0.25
    hunt: 45,                                            // 3단계 사냥 시간(초)
    boss: { hp: 3000, perKill: 36, time: 70, speed: 140, fireEvery: 0.22, phaseTime: 5, ringSpeed: 125, aimSpeed: 250, dmg: 14, mobs: 6, mobHp: 40, mobSpeed: 62, mobDmg: 10, /* 2026-12-09 강화 */
      karts: 3, kartSpeed: 165, kartDmg: 16,
      mirrorDelay: 3, mirrorDmg: 14, pressSize: 44, pressWarn: 2, pressEvery: 2.6, pressCount: 6, pressDmg: 30, /* 체력 50% 기믹: 거울 샘플·압착 경고 */ gearAtk: 0.02, gearDef: 0.5 }, // 카트 고블린 · 보스 장비 반영 비율(공격 장비 1당 피해 +2%, 방어 장비의 50%만 방어력)
  },
  creditsTime: 28, e5CrushVol: 0.2, // 진엔딩 폐기 장면 압착음 크기(원래 1 → 너무 커서 놀람)
                                         // 엔딩 크레딧 길이(초)
  e5Need: 3,                                             // 2026-12-08 C안: 게임 4~5개 중 아무 3개 LV10 승리 → E5
  hackUnlock: 100,                                       // 해킹 툴 1개 해금 비용(CR). 불이익(대가)은 없음
  hacks: [
    { id: 'shield',  game: 'dodge', name: '쉴드 모듈',   desc: '닷지: 판마다 1회 피격을 막아 줌' },
    { id: 'slowAI',  game: 'dodge', name: '신호 지연기', desc: '닷지: AI 반응이 느려짐', reaction: 0.15 },
    { id: 'homing',  game: 'duel',  name: '유도 칩',     desc: '데스매치: 내 탄이 AI 쪽으로 약하게 휘어짐', turn: 1.4 },
    { id: 'weaken',  game: 'duel',  name: '체력 해킹',   desc: '데스매치: AI가 체력 2로 시작', hp: 2 },
    { id: 'throttle',game: 'race',  name: '출력 제한기', desc: '레이스: AI 최고 속도가 낮아짐', mul: 0.88 },
    { id: 'grip',    game: 'race',  name: '접지 칩',     desc: '레이스: 잔디에서 느려지지 않음' },
    { id: 'xpup',    game: 'rpg',   name: '경험치 증폭기', desc: 'RPG: 경험치 획득량 +10%', mul: 1.1 },          // 2026-12-09
    { id: 'rare',    game: 'rpg',   name: '희귀도 조작기', desc: 'RPG: 고급·희귀·전설 장비 확률 +50%', mul: 1.5 },  // 일반 확률을 그만큼 낮춤
  ],
  sleepAnim: { move: 1.2, close: 1.0, dark: 1.4, open: 0.9, wake: 1.2 }, // 수면 연출(초): 눕기 → 눈 감기 → 암전 → 눈 뜨기 → 일어나기
  escapeAnim: { flash: 1.0, rise: 7.0 },                  // 탈출 연출(초)
  cheatCountdown: 5,                                       // 벽을 뚫기 시작하면 [부정행위 감지] 카운트다운(초). 그 안에 구멍으로 나가면 E2, 못 나가면 압착(E4)
  knife: { maxScratch: 10, swipe: 0.25 },                 // 칼: 벽 긁기 자국 최대 10개, 휘두르기(초)
  cutAnim: { zoom: 0.8, slash: 0.5, split: 1.0, paper: 1.0, discard: 0.8 }, // 인형 가르기 연출(초)
  records: { show: 5, keep: 20 },                         // 이 기기에 남는 지난 회차 뇌 기록: 보관함에 최대 5개 표시
  net: { base: 'https://sample-api.sample-game.workers.dev', timeout: 4 },  // 랭킹 서버 주소 · 응답 대기(초)
  bgm: { fadeIn: 2.5, fadeOut: 1.2, // 배경음: 보스전만 (2026-12-09 다른 곡은 사용자 결정으로 삭제)
    level: { pad: 0.035, bass: 0.07, arp: 0.032, kick: 0.11, hat: 0.016 }, // 악기별 크기 — 효과음보다 확실히 작게
    tracks: { // root: 기준음(MIDI), prog: [화음종류 m/M/s, 기준음에서 반음 거리], bass: whole/half/quarter/pulse, kick: 0~2
      boss:  { bpm: 116, root: 38, prog: [['m',0],['m',0],['M',-4],['M',-5]], barsPerChord: 1, bass: 'pulse',   arpDensity: 0.4,  kick: 2, hat: 1, seed: 83 } } }, // 보스: 낮고 단단하게
  sampleStart: 427,                                       // 샘플 번호 시작값 (서버 연결 전: 이 기기 안에서만 증가)
  e5Anim: { final: 9.0, crush: 5.0, wave: 2.6, drop: 0.35, squash: 0.25, nearShard: 28, shardsPer: 24, dump: 4.5, vault: 7.0, hold: 2.2, close: 1.2 }, // E5 연출(초)·압착 파도·파편 범위(m)·박스당 파편 수
  e1Anim: { open: 1.5, claw: 1.5, grab: 0.6, lift: 1.4, store: 2.5, recs: 3.0, pull: 4.0 }, // E1 연출(초)
  timing: { resultWait: 2.2, crushInside: 0.8, outsideHold: 0.7, pressDrop: 0.6, squash: 0.2, crushAfter: 1.8, boxDrop: 1.1, boxHold: 0.9 }, // boxDrop/boxHold: 새 박스가 내려와 놓이는 연출(초)
};
