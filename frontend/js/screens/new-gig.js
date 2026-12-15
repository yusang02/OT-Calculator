// 새 일: 콘서트·역할·시작 날짜, 그리고 일수
import { ROLES, MAX_DAYS } from '../config.js';
import { S } from '../state.js';
import { today, dow } from '../calc.js';
import { $, esc, show, setBar, roll, band } from '../ui.js';
import { openDay } from './day.js';

export function newGig() {
  S.gig = { concert: '', role: '', custom: false, start: today(), memo: '' };
  S.entries = []; S.days = 5; S.viewing = null; S.fromResult = false;
  openGig();
}
$('roles').innerHTML = ROLES.map(r => `<button class="chip" data-role="${esc(r)}">${esc(r)}</button>`).join('') + '<button class="chip" data-custom="1">직접 입력</button>';
export function openGig() {
  show('gig');
  setBar(0);
  $('concert').value = S.gig.concert;
  $('roleCustom').value = S.gig.custom ? S.gig.role : '';
  $('start').value = S.gig.start;
  $('cta').textContent = '다음';
  renderGig();
}
function renderGig() {
  const g = S.gig;
  document.querySelectorAll('#roles .chip').forEach(c => c.classList.toggle('on', g.custom ? !!c.dataset.custom : c.dataset.role === g.role && !!g.role));
  $('roleCustom').hidden = !g.custom;
  $('startDow').textContent = g.start ? `${dow(g.start)}요일부터` : '';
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
