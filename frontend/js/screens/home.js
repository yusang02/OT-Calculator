// 홈: 일한 기록 목록
import * as api from '../api.js';
import { S } from '../state.js';
import { pd, dow, ym, rm, left } from '../calc.js';
import { $, esc, show, oops, loading, showError } from '../ui.js';
import { openProfiles } from './profiles.js';
import { openSaved } from './result.js';

export async function openHome(justSaved) {
  S.viewing = null;
  S.loading = null;  // 기록을 받는 중에 목록으로 돌아왔으면 그 응답은 버린다
  show('home');
  $('switch').textContent = S.profile ? S.profile.name : '프로필';  // 오른쪽 위에 지금 프로필 이름. 누르면 설정
  $('cta').textContent = '+ 새 일';
  // 처음 열 때(또는 프로필이 바뀌었을 때)만 빈 모양을 보여 준다. 다시 돌아올 때는 있던 목록을 둔 채로 새로 받는다
  const who = S.profile && S.profile.id;
  const first = homeFor !== who;
  if (first) { homeFor = who; byId = new Map(); $('homeList').innerHTML = ''; }
  let gigs;
  try { gigs = await (first ? loading(api.listGigs(), () => { if (S.step === 'home') $('homeList').innerHTML = skGigs(); }) : api.listGigs()); } catch (e) {
    if (e.code === 'NO_SESSION') return openProfiles();
    if (S.step !== 'home') return;
    // 처음 받는 목록이 실패하면 빈 화면 대신 오류 화면. 이미 목록이 있으면 그대로 두고 짧게 알린다
    if (first) { homeFor = null; return showError($('homeList'), e, () => openHome()); }
    return oops(e);
  }
  if (S.step !== 'home') return;  // 받는 사이 다른 화면으로 갔으면 그리지 않는다
  if (!gigs.length) { $('homeList').innerHTML = '<p class="empty">아직 저장한 일이 없어요</p>'; return; }
  byId = new Map(gigs.map(g => [g.id, g]));
  let last = '';
  $('homeList').innerHTML = gigs.map(g => {
    const a = g.days[0].date;
    const head = ym(a) !== last ? `<div class="month">${ym(a)}</div>` : '';
    last = ym(a);
    return head + `
      <button class="gig${g.id === justSaved ? ' new' : ''}" data-id="${esc(g.id)}">
        <span class="db"><b class="num">${pd(a).getDate()}</b><span>${dow(a)}</span>${left(g) ? '<i class="dot" aria-label="아직 다 안 적었어요"></i>' : ''}</span>
        <span class="mid"><div class="t">${esc(g.concert)}</div><div class="s">${esc(g.role)}</div></span>
        ${g.receivedAmount != null
          ? `<span class="p num">${rm(Number(g.receivedAmount))}</span>`
          : `<span class="p num est-amt" aria-label="예상 금액 ${rm(g.total)}">${rm(g.total)}</span>`}
      </button>`;
  }).join('');
  $('homeList').querySelectorAll('.gig').forEach((d, i) => { d.classList.add('in'); d.style.animationDelay = Math.min(0.15 + i * 0.04, 0.6) + 's'; });
}
// byId: 목록에서 이미 받은 기록. 목록 응답에 기록 전체가 들어 있어서 결과 화면을 바로 그릴 수 있다
let homeFor = null, byId = new Map();
const skGigs = () => '<i class="sk" style="width:72px;height:16px;margin:12px 0 8px"></i>' + Array.from({ length: 4 }, () => `
  <div class="sk-gig"><i class="sk round" style="width:52px;height:52px"></i>
    <span class="mid"><i class="sk" style="width:62%"></i><i class="sk" style="width:38%;height:15px;margin-top:8px"></i></span>
    <i class="sk" style="width:70px"></i></div>`).join('');
const skDays = n => Array.from({ length: Math.min(n || 3, 6) }, () => `
  <div class="sk-day"><span class="mid"><i class="sk" style="width:46%"></i><i class="sk" style="width:58%;height:15px;margin-top:8px"></i></span>
    <i class="sk" style="width:64px"></i></div>`).join('');

// 저장한 일을 누르면 목록에서 받아 둔 내용으로 결과 화면을 바로 그리고, 뒤에서 최신 내용을 받아 다르면 바꾼다.
// 목록에 없으면 받아 오는데, 느릴 때만 결과 화면 모양의 skeleton을 보여 준다
$('homeList').onclick = async ev => {
  const b = ev.target.closest('.gig'); if (!b) return;
  const id = b.dataset.id, known = byId.get(id);
  S.loading = id;
  if (known) openSaved(known);
  try {
    const g = await (known ? api.getGig(id) : loading(api.getGig(id), () => {
      if (S.loading !== id || S.step !== 'home') return;
      $('skDays').innerHTML = skDays(3);
      show('loading');
    }));
    byId.set(id, g);
    if (S.loading !== id) return;
    if (!known) { if (S.step === 'home' || S.step === 'loading') openSaved(g); return; }
    // 이미 보여 주는 중: 그사이 사용자가 고치기 시작했으면 건드리지 않는다
    if (S.step === 'result' && S.viewing && S.viewing.id === id && !S.dirty && JSON.stringify(g) !== JSON.stringify(known)) openSaved(g);
  } catch (e) {
    if (known) return;  // 이미 보여 주고 있으니 조용히 넘어간다
    if (S.step !== 'loading' && S.step !== 'home') return;
    if (e.code === 'NO_SESSION') return openProfiles();
    if (S.step === 'loading') openHome();
    oops(e);
  }
};
