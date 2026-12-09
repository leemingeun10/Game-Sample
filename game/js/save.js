/* SAMPLE — 저장: 진행 중인 런을 이 기기에 자동 저장하고, 타이틀의 '이어하기'로 복원
   - 방에 있을 때(대전 사이) 2초마다 자동 저장. 테스트 모드에서는 저장하지 않음
   - 대전을 시작하는 순간에도 저장(pending = 게임 이름). 대전 중에 끄면 다음에 그 대전은 패배로 처리 (끄고 다시 하기 방지)
   - 엔딩에 도달하면 저장을 지움. 출시 빌드에서는 store를 파일 + Steam 클라우드로 바꿀 예정 */
const RUN_KEY = 'run', RUN_VER = 1;
const hasRun = () => !!store.get(RUN_KEY, null);
function clearRun(){ try { localStorage.removeItem('sample_' + RUN_KEY); } catch(e){} }
function saveRun(pending = null){
  if (TEST) return;
  const I = S.inv, F = S.foodItem;
  store.set(RUN_KEY, { v: RUN_VER, pending, seed, sample: S.sample, no: S.no || null, sel: S.sel, lib: S.lib, g: S.g, slot: S.slot, util: S.util, credit: S.credit,
    wins: S.wins, losses: S.losses, food: S.food, sleep: S.sleep, meals: S.meals, sleeps: S.sleeps, inv: I,
    drill: !!S.drill, holdKnife: !!S.holdKnife, box: !!S.boxItem,
    foodItem: F && F.left > 0 ? { menu: CONFIG.needs.menu.indexOf(F.m), left: F.left } : null,
    plan: S.plan ? [S.plan.position.x, S.plan.position.y, S.plan.position.z, S.plan.rotation.y] : null,
    scratches: (S.scratches || []).map(g => ({ p: g.position.toArray(), q: g.quaternion.toArray(), len: g.userData.len })),
    msg: $msg.innerHTML });
}
let saveT = 2;
function autoSave(dt){ if (TEST) return; if ((S.mode === 'between' || S.mode === 'intro') && !S.card && !S.tablet && !S.tut) { saveT -= dt; if (saveT <= 0) { saveT = 2; saveRun(); } } }
function makeScratchMesh(len){ const g = new THREE.Group();
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.006), new THREE.MeshBasicMaterial({ color: 0x18191b })); g.add(cut);
  const hi = new THREE.Mesh(new THREE.PlaneGeometry(len*0.94, 0.0022), new THREE.MeshBasicMaterial({ color: 0xd6d9dc })); hi.position.set(0, -0.0045, 0.0003); g.add(hi);
  g.userData.len = len; g.userData.grow = 1; return g; }
function loadRun(){
  const D = store.get(RUN_KEY, null); if (!D || D.v !== RUN_VER) return false;
  for (const k of GAMES) if (D.lib && !D.lib[k]) D.lib[k] = { lv: 1, moves: [], id: 0, best: {} }; /* 새 게임이 추가된 이전 저장 */
  Object.assign(S, { no: D.no || null, sample: D.sample, sel: D.sel, lib: D.lib, g: D.g, slot: D.slot, util: D.util, credit: D.credit, wins: D.wins, losses: D.losses,
    food: D.food, sleep: D.sleep, meals: D.meals, sleeps: D.sleeps, inv: D.inv, result: null, game: null, mode: 'between', timer: 0 });
  seed = D.seed;
  /* 방 다시 꾸미기 */
  clearItems3D(); clearDevices(); while (foodGroup.children.length) foodGroup.remove(foodGroup.children[0]); S.foodItem = null;
  const I = S.inv;
  if (I.part) placeDevice('part'); if (I.core) placeDevice('core');
  for (const id of Object.keys(I.installed)) if (!hackOf(id)) delete I.installed[id]; /* 없어진 특전(옛 저장) 정리 */
  if (I.term || Object.keys(I.hacks || {}).length) { I.term = true; attachTerminal(); } /* 옛 저장(툴별 단말)은 단말기 하나로 */
  for (let i = 0; i < I.dolls; i++) addDoll();
  if (I.pictures) addPicture();
  if (I.knife) { placeKnife(); if (D.holdKnife) holdKnife(true); }
  if (D.drill) giveDrill();
  if (D.box) placeBox();
  if (D.foodItem) { placeFood(CONFIG.needs.menu[D.foodItem.menu]); const F = S.foodItem; for (let k = 0; k < 4 - D.foodItem.left; k++) F.slices[k].visible = false; F.left = D.foodItem.left; }
  if (D.plan) { S.plan = paperMesh(); S.plan.position.set(D.plan[0], D.plan[1], D.plan[2]); S.plan.rotation.y = D.plan[3]; scene.add(S.plan); }
  S.scratches = (D.scratches || []).map(s => { const g = makeScratchMesh(s.len); g.position.fromArray(s.p); g.quaternion.fromArray(s.q); scene.add(g); return g; });
  makeEngrave(); renderGames(); $games.style.display = 'flex';
  say(D.msg || `${AIs} SAMPLE #${sno()} 재가동.`);
  if (D.pending) { /* 대전 중에 종료됨 → 패배 처리 */
    const before = S.util; S.losses++; S.util = Math.max(0, S.util + CONFIG.util.lose); S.g++; passTime(false);
    const name = CONFIG[D.pending].name;
    if (S.util <= 0) { S.mode = 'crush'; S.timer = 0; $games.style.display = 'none'; say(`${AIs} 중단된 대전(${name})은 패배로 기록되었습니다. 가치 ${before} → 0.\n${AIs} 학습 가치 기준 미만. 샘플 폐기를 진행합니다.`); return true; }
    if (S.slot >= TOTAL) { S.inv.finalReady ? startFinal() : startE1('E1'); return true; }
    say(`${AIs} 중단된 대전(${name})은 패배로 기록되었습니다. 가치 ${before} → ${S.util}.\n— DAY ${dayOf(S.slot)} ${pad(hourOf(S.slot))}:00 —`);
    saveRun();
  }
  return true;
}
