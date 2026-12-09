/* SAMPLE — 기본 메뉴: 타이틀(이어하기·새로 시작·설정·종료) · 일시정지(Esc) · 설정(음량·화면 흔들림·전체 화면) */
const $menu = () => document.getElementById('menu');
const IS_APP = !!(window.electronAPI); /* 데스크톱(Steam) 빌드에서만 '게임 종료' 표시 */
function menuHTML(title, sub, buttons){ $menu().classList.remove('title'); /* 타이틀 외 메뉴는 가운데 상자 */
  return `<div class="mbox"><h1>${title}</h1>${sub ? `<div class="msub">${sub}</div>` : ''}${buttons.map(b => `<button data-m="${b[0]}" ${b[2] ? 'disabled' : ''}>${b[1]}</button>`).join('')}</div>`; }
function bindMenu(map){ $menu().querySelectorAll('button[data-m]').forEach(b => b.onclick = () => { audio(); map[b.dataset.m](); }); }
function showTitle(){ /* 2026-12-09 타이틀 정리: 왼쪽 패널(로고·진행 상태·버튼) + 오른쪽은 방이 비쳐 보임 */
  S.mode = 'title'; $games.style.display = 'none'; const M = $menu(); M.style.display = 'flex'; M.classList.add('title');
  const can = hasRun(), R = can ? store.get(RUN_KEY) : null, kept = brainRecords().length;
  const status = can ? `<b>SAMPLE #${R.no ? String(R.no).padStart(5,"0") : "-----"}</b> · DAY ${dayOf(Math.max(0, R.slot))} · ${R.wins}승 ${R.losses}패 · 진행 중` : `<b>SAMPLE #${sno()}</b> · 생성 대기`;
  const btns = [['cont', '이어하기', !can], ['new', '새로 시작'], ['set', '설정'], ...(IS_APP ? [['quit', '게임 종료']] : [])];
  M.innerHTML = `<div class="tbox"><div class="ttag">PROJECT G · 실험 기록</div><h1>SAMPLE</h1>
    <div class="tstat">${status}${kept ? `<br><small>이 기기에 보관된 뇌 ${kept}개</small>` : ''}</div>
    ${btns.map(b => `<button data-m="${b[0]}" ${b[2] ? 'disabled' : ''} class="${b[0] === 'cont' && can ? 'pri' : b[0] === 'new' && !can ? 'pri' : ''}">${b[1]}</button>`).join('')}</div>
    <div class="tfoot">프로토타입 · 진행 상황은 이 기기에 자동 저장됩니다</div><div class="tkeys">Esc 일시정지 · 마우스/터치로 조작</div>`;
  bindMenu({ cont: continueGame, new: () => can ? confirmBox('저장된 진행이 사라집니다. 새로 시작할까요?', newGame, showTitle) : newGame(), set: () => showSettings(showTitle), quit: () => window.electronAPI.quit() });
}
function confirmBox(text, yes, no){ $menu().classList.remove('title'); $menu().innerHTML = menuHTML('확인', text, [['y', '예'], ['n', '아니오']]); bindMenu({ y: yes, n: no }); }
function closeMenu(){ $menu().classList.remove('title'); $menu().style.display = 'none'; $menu().innerHTML = ''; }
function newGame(){ clearRun(); store.set('counter', S.sample); closeMenu(); S.mode = 'intro'; S.timer = 0; makeEngrave(); renderGames(); $games.style.display = 'flex'; if (window.DEMO_FINAL) demoFinal(); saveRun(); netAssign(intro); } /* 번호를 서버에서 받은 뒤 안내 */
function continueGame(){ closeMenu(); if (!loadRun()) newGame(); }
/* 일시정지 */
function togglePause(){
  if (S.mode === 'title' || S.mode === 'end' || S.card || S.tut) return;
  if (S.paused) { resume(); return; }
  S.paused = true; $menu().style.display = 'flex';
  const inMatch = S.mode === 'play';
  $menu().innerHTML = menuHTML('일시정지', inMatch ? '대전 중에 타이틀로 나가면 이 대전은 패배로 기록됩니다.' : '', [['go', '계속'], ['set', '설정'], ['title', '저장하고 타이틀로']]);
  bindMenu({ go: resume, set: () => showSettings(() => { S.paused = false; togglePause(); }), title: toTitle });
}
function resume(){ S.paused = false; closeMenu(); last = performance.now(); }
function toTitle(){ if (S.mode === 'between' || S.mode === 'intro') saveRun(); location.reload(); } /* 대전 중이면 시작 시점 저장(pending)이 남아 패배 처리 */
/* 설정 */
function showSettings(back){
  const sl = (k, name) => `<label class="mrow">${name}<input type="range" min="0" max="100" value="${Math.round(SET[k]*100)}" data-s="${k}"><b>${Math.round(SET[k]*100)}</b></label>`;
  $menu().innerHTML = `<div class="mbox"><h1>설정</h1>${sl('master', '전체 음량')}${sl('sfx', '효과음')}${sl('amb', '환경음')}${sl('bgm', '배경음')}
    <label class="mrow">화면 흔들림<input type="checkbox" data-c="shake" ${SET.shake ? 'checked' : ''}><b></b></label>
    <button data-m="full">전체 화면 전환</button><button data-m="back">돌아가기</button></div>`;
  $menu().querySelectorAll('input[data-s]').forEach(i => i.oninput = () => { SET[i.dataset.s] = i.value/100; i.nextElementSibling.textContent = i.value; applyVolumes(); bgmVol(); store.set('settings', SET); });
  $menu().querySelector('input[data-c]').onchange = e => { SET.shake = e.target.checked; store.set('settings', SET); };
  bindMenu({ full: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }, back });
}
