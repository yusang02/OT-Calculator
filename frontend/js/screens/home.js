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
  $('switch').textContent = S.profile ? S.profile.name : '프로필';  // 오른쪽 위에 지금 프로필 이름 (나중에 설정으로 연결할 자리)
  $('cta').textContent = '+ 새 일';
  let gigs;
  try { gigs = await api.listGigs(); } catch (e) { if (e.code === 'NO_SESSION') return openProfiles(); return oops(e); }
  if (!gigs.length) { $('homeList').innerHTML = '<p class="empty">아직 저장한 일이 없어요</p>'; return; }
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
$('homeList').onclick = async ev => {
  const b = ev.target.closest('.gig'); if (!b) return;
  try { openSaved(await api.getGig(b.dataset.id)); } catch (e) { oops(e); }
};
