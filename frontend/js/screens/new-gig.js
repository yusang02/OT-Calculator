// 새 일: 콘서트·역할·시작 날짜, 그리고 일수
import { ROLES, MAX_DAYS } from '../config.js';
import { S } from '../state.js';
import { today, dow } from '../calc.js';
import { $, esc, show, setBar, roll, band } from '../ui.js';
import { openDay } from './day.js';
import { openResult } from './result.js';

export function newGig() {
  S.gig = { concert: '', role: '', custom: false, start: today(), memo: '' };
  S.entries = []; S.days = 5; S.viewing = null; S.fromResult = false; S.editing = null;
  openGig();
}
$('roles').innerHTML = ROLES.map(r => `<button class="chip" data-role="${esc(r)}">${esc(r)}</button>`).join('') + '<button class="chip" data-custom="1">직접 입력</button>';
export function openGig() {
  show('gig');
  setBar(0);
  $('concert').value = S.gig.concert;
  $('roleCustom').value = S.gig.custom ? S.gig.role : '';
  $('start').value = S.gig.start;
  // 저장한 일의 이름·역할 고치기: 같은 화면을 쓰되 날짜는 못 바꾼다
  const ed = !!S.editing;
  $('gigTitle').textContent = ed ? '공연 이름과 역할을\n고쳐 주세요' : '어떤 일이었나요?';
  $('start').disabled = ed;
  $('cta').textContent = ed ? '완료' : '다음';
  if (ed) $('barWrap').classList.add('off');
  renderGig();
}
// 결과 화면의 "수정": 고치기 전 값을 기억해 두고 같은 화면을 연다
export function editGig() {
  S.editing = { concert: S.gig.concert, role: S.gig.role };
  S.gig.custom = !ROLES.includes(S.gig.role);
  openGig();
}
// 완료: 바뀐 게 있으면 결과 화면 버튼이 '저장'이 된다 (저장은 거기서 한 번에)
export function finishEdit() {
  const g = S.gig, was = S.editing;
  g.concert = g.concert.trim(); g.role = g.role.trim();
  if (!g.concert || !g.role) return;
  if (g.concert !== was.concert || g.role !== was.role) S.dirty = true;
  S.editing = null;
  openResult();
}
// 뒤로: 고친 건 버리고 결과 화면으로
export function cancelEdit() {
  Object.assign(S.gig, S.editing);
  S.editing = null;
  openResult();
}
function renderGig() {
  const g = S.gig;
  document.querySelectorAll('#roles .chip').forEach(c => c.classList.toggle('on', g.custom ? !!c.dataset.custom : c.dataset.role === g.role && !!g.role));
  $('roleCustom').hidden = !g.custom;
  $('startDow').textContent = g.start ? `${dow(g.start)}요일부터` + (S.editing ? ' · 날짜는 바꿀 수 없어요' : '') : '';
  $('cta').disabled = !(g.concert.trim() && g.role.trim() && g.start);
}
$('concert').oninput = () => { S.gig.concert = $('concert').value; renderGig(); };
$('roles').onclick = ev => {
  const c = ev.target.closest('.chip'); if (!c) return;
  if (c.dataset.custom) { S.gig.custom = true; S.gig.role = $('roleCustom').value; renderGig(); $('roleCustom').focus(); }
  else { S.gig.custom = false; S.gig.role = c.dataset.role; renderGig(); }
};
$('roleCustom').oninput = () => { S.gig.role = $('roleCustom').value; renderGig(); };
$('start').oninput = $('start').onchange = () => { S.gig.start = $('start').value; renderGig(); };

// ---------- 일수 ----------
export function openDays() { show('days'); renderDays(); }
function renderDays() {
  roll($('count'), S.days, null, String);
  $('minus').classList.toggle('lim', S.days <= 1);
  $('plus').classList.toggle('lim', S.days >= MAX_DAYS);
  $('cta').textContent = '다음';
  $('cta').disabled = false;
  setBar(0);
}
// 끝에서 더 누르면 고무줄처럼 밀렸다가 돌아온다
$('minus').onclick = () => { if (S.days <= 1) return band($('count').parentNode, -1); S.days--; renderDays(); };
$('plus').onclick = () => { if (S.days >= MAX_DAYS) return band($('count').parentNode, 1); S.days++; renderDays(); };

export function startDays() {
  const prev = S.entries;
  S.entries = Array.from({ length: S.days }, (_, i) => prev[i] || null);
  S.cur = 0; S.fromResult = false;
  openDay();
}
