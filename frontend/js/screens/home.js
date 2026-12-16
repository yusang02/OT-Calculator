// 홈: 일한 기록 목록
import * as api from '../api.js';
import { S } from '../state.js';
import { pd, dow, ym, rm, left } from '../calc.js';
import { $, esc, show, oops } from '../ui.js';
import { openProfiles } from './profiles.js';
import { openSaved } from './result.js';

export async function openHome(justSaved) {
  S.viewing = null;
  show('home');
  $('switch').textContent = S.profile ? S.profile.name : '프로필';  // 오른쪽 위에 지금 프로필 이름. 누르면 설정
  $('cta').textContent = '+ 새 일';
  // 처음 열 때(또는 프로필이 바뀌었을 때)만 빈 모양을 보여 준다. 다시 돌아올 때는 있던 목록을 둔 채로 새로 받는다
  const who = S.profile && S.profile.id;
  if (homeFor !== who) { homeFor = who; $('homeList').innerHTML = skGigs(); }
  let gigs;
  try { gigs = await api.listGigs(); } catch (e) { if (e.code === 'NO_SESSION') return openProfiles(); return oops(e); }
  if (S.step !== 'home') return;  // 받는 사이 다른 화면으로 갔으면 그리지 않는다
  if (!gigs.length) { $('homeList').innerHTML = '<p class="empty">아직 저장한 일이 없어요</p>'; return; }
  dayCount = new Map(gigs.map(g => [g.id, g.days.length]));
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
let homeFor = null, dayCount = new Map();
const skGigs = () => '<i class="sk" style="width:72px;height:16px;margin:12px 0 8px"></i>' + Array.from({ length: 4 }, () => `
  <div class="sk-gig"><i class="sk round" style="width:52px;height:52px"></i>
    <span class="mid"><i class="sk" style="width:62%"></i><i class="sk" style="width:38%;height:15px;margin-top:8px"></i></span>
    <i class="sk" style="width:70px"></i></div>`).join('');
const skDays = n => Array.from({ length: Math.min(n || 3, 6) }, () => `
  <div class="sk-day"><span class="mid"><i class="sk" style="width:46%"></i><i class="sk" style="width:58%;height:15px;margin-top:8px"></i></span>
    <i class="sk" style="width:64px"></i></div>`).join('');

// 저장한 일을 누르면 바로 결과 화면 모양을 먼저 보여 주고, 서버에서 받으면 채운다
$('homeList').onclick = async ev => {
  const b = ev.target.closest('.gig'); if (!b) return;
  const id = b.dataset.id;
  S.loading = id;
  $('skDays').innerHTML = skDays(dayCount.get(id));
  show('loading');
  try {
    const g = await api.getGig(id);
    if (S.step === 'loading' && S.loading === id) openSaved(g);
  } catch (e) {
    if (S.step !== 'loading') return;
    if (e.code === 'NO_SESSION') return openProfiles();
    openHome(); oops(e);
  }
};
