// 결과: 새로 계산한 결과와 저장된 기록을 같은 화면으로 보여 준다
import * as api from '../api.js';
import { S, dateOf } from '../state.js';
import { totals, to12, show12, range, md, dow, rm, hm } from '../calc.js';
import { $, esc, show, setBar, roll, replay, toast, oops, busy } from '../ui.js';
import { openHome } from './home.js';
import { openProfiles } from './profiles.js';
import { openDay } from './day.js';
import { editGig } from './new-gig.js';
import { getRate, won } from '../fx.js';

export function openResult() {
  const { rs, filled, base, ot, otMin, mins } = totals(S.entries);
  const v = !!S.viewing;

  show('result');
  setBar(1);
  $('resEyebrow').textContent = S.gig.concert;
  $('infoEdit').hidden = !v;
  const first = dateOf(0), last = dateOf(S.days - 1);
  $('resMeta').innerHTML = esc(S.gig.role) + (first ? `<br>${range(first, last)}` : '');
  const rollMs = roll($('total'), base + ot, 0);
  $('basePay').textContent = rm(base);
  $('otPay').textContent = rm(ot);
  $('hours').textContent = hm(mins);
  $('avgHours').textContent = filled ? hm(Math.round(mins / filled)) : '–';
  $('otHours').textContent = otMin ? hm(otMin) : '없음';

  const chev = '<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  $('list').innerHTML = S.entries.map((e, i) => {
    const r = rs[i], d = dateOf(i);
    const head = `<div class="t">${i + 1}일차${d ? ` <span class="dw">${md(d)} ${dow(d)}</span>` : ''}</div>`;
    if (!r) return `<button class="day todo" data-i="${i}" aria-label="${i + 1}일차 적기">
      <span class="mid">${head}<div class="s">아직 안 적었어요</div></span><span class="p">적기</span>${chev}
    </button>`;
    const s = e.mode === 'time' ? `${show12(e.tin)} – ${show12(e.tout)}` + (e.over24 ? ` (${hm(r.mins)})` : '') : r.kind;
    return `<button class="day" data-i="${i}" aria-label="${i + 1}일차 수정하기">
      <span class="mid">${head}<div class="s num">${s}</div></span>
      <span class="p num">${rm(r.base + r.ot)}${r.otMin ? `<div class="s ot">OT ${hm(r.otMin)}</div>` : ''}</span>${chev}
    </button>`;
  }).join('');
  $('list').querySelectorAll('.day').forEach((d, i) => { d.classList.add('in'); d.style.animationDelay = (0.3 + i * 0.06) + 's'; });
  // 끝에 OT를 한 번 더 강조한다
  $('otRow').classList.remove('peak');
  clearTimeout(S.peakT);
  if (ot > 0) S.peakT = setTimeout(() => replay($('otRow'), 'peak'), rollMs + 150);

  $('memo').value = S.gig.memo || '';
  memoMode(!!$('memo').value);
  gotMode();

  // 저장한 일: 고친 게 있으면 저장, 안 적은 날이 남았으면 이어서 적기
  $('cta').textContent = !v || S.dirty ? '저장' : filled < S.days ? '이어서 적기' : '목록으로';
  $('cta').disabled = false;
}
$('list').onclick = ev => {
  const b = ev.target.closest('.day'); if (!b) return;
  S.cur = +b.dataset.i; S.fromResult = true; openDay();
};
// 메모: 글이 늘면 칸도 같이 늘린다. 저장한 일에서 고치면 버튼이 '저장'으로 바뀐다
function fitMemo() {
  const m = $('memo');
  m.style.height = 'auto';
  m.style.height = m.scrollHeight + m.offsetHeight - m.clientHeight + 'px';
}
function memoMode(open) {
  $('memo').hidden = !open; $('memoAdd').hidden = open;
  $('memo').parentNode.classList.toggle('open', open);
  if (open) fitMemo();
}
$('memoAdd').onclick = () => { memoMode(true); $('memo').focus(); };
$('memo').onblur = () => { if (!$('memo').value.trim()) memoMode(false); };
$('memo').oninput = () => {
  S.gig.memo = $('memo').value;
  fitMemo();
  if (S.viewing && !S.dirty) { S.dirty = true; $('cta').textContent = '저장'; }
};
// 실제 받은 금액: 비어 있으면 "+ 받은 금액 입력", 적었으면 금액만 굵게. 누르면 숫자 키패드로 고친다.
// 예상 금액과의 차이는 보여 주지 않는다
const hasGot = () => S.gig.receivedAmount != null;
function gotMode(edit) {
  $('gotAdd').hidden = edit || hasGot();
  $('gotVal').hidden = edit || !hasGot();
  $('gotEdit').hidden = !edit;
  if (hasGot()) $('gotNum').textContent = rm(S.gig.receivedAmount);
  showKrw();
  if (edit) {
    $('gotIn').value = hasGot() ? String(S.gig.receivedAmount) : '';
    $('gotIn').focus();
  }
}
// "1,234.50" "RM 1234" 같이 적어도 숫자만 읽는다. 비우면 받은 금액을 지운다
function readGot(v) {
  v = String(v).replace(/[^\d.]/g, '');
  if (!v) return null;
  const n = Math.round(parseFloat(v) * 100) / 100;
  return isFinite(n) ? n : null;
}
$('gotAdd').onclick = $('gotVal').onclick = () => gotMode(true);
$('gotIn').onkeydown = ev => { if (ev.key === 'Enter') $('gotIn').blur(); if (ev.key === 'Escape') { ev.preventDefault(); gotMode(false); } };
$('gotIn').onblur = () => {
  if ($('gotEdit').hidden) return;
  const n = readGot($('gotIn').value);
  if (n !== (S.gig.receivedAmount ?? null)) {
    S.gig.receivedAmount = n;
    if (S.viewing && !S.dirty) { S.dirty = true; $('cta').textContent = '저장'; }
  }
  gotMode(false);
};
// 원화 환산: 받은 금액이 있으면 그 금액, 없으면 예상 총액. 환율을 못 받으면 줄을 숨긴다
const krwAmount = () => hasGot() ? S.gig.receivedAmount : (t => t.base + t.ot)(totals(S.entries));
async function showKrw() {
  const amt = krwAmount();
  krwTip(false);
  const fx = amt > 0 ? await getRate() : null;
  if (krwAmount() !== amt) return; // 기다리는 사이 금액이 바뀌었으면 그 뒤 호출에 맡긴다
  $('krwRow').hidden = !fx;
  $('krwRow').classList.toggle('got', hasGot());
  if (!fx) return;
  $('krw').textContent = won(amt * fx.rate);
  const [, m, d] = (fx.date || '').split('-');
  $('krwTip').innerHTML = `<b class="num">1 RM = ₩${Math.round(fx.rate).toLocaleString('ko-KR')}</b>` + (m ? `<br>${+m}/${+d} 기준` : '');
}
// ⓘ 누르면 적용한 환율을 작은 말풍선으로. 다른 곳을 누르면 닫힌다
function krwTip(open) {
  $('krwTip').hidden = !open;
  $('krwInfo').setAttribute('aria-expanded', open);
  if (open) {
    // 말풍선 꼬리를 아이콘 가운데에 맞춘다
    const i = $('krwInfo').getBoundingClientRect(), t = $('krwTip').getBoundingClientRect();
    $('krwTip').style.setProperty('--tip-x', (i.left + i.width / 2 - t.left - 6) + 'px');
  }
}
$('krwInfo').onclick = ev => { ev.stopPropagation(); krwTip($('krwTip').hidden); };
document.addEventListener('click', ev => { if (!$('krwTip').hidden && !ev.target.closest('#krwTip')) krwTip(false); });
// 다 적지 않아도 저장한다. 안 적은 날은 mode 없이 남겨 두고 나중에 이어서 적는다
// btn: 누른 버튼(아래 '저장' 또는 '여기까지 저장'). 저장하는 동안 로딩 표시를 돌리고 두 버튼을 잠근다
export async function save(btn = $('cta')) {
  if (S.busy) return;
  S.busy = true; busy(btn);
  const { rs, base, ot } = totals(S.entries);
  const days = S.entries.map((e, i) => rs[i] ? { date: dateOf(i), mode: e.mode, tin: e.tin, tout: e.tout, over24: !!e.over24 } : { date: dateOf(i), mode: null });
  try {
    const data = { concert: S.gig.concert, role: S.gig.role, memo: S.gig.memo || '', receivedAmount: S.gig.receivedAmount ?? null, days, base, ot, total: base + ot };
    const saved = S.viewing ? await api.updateGig(S.viewing.id, data) : await api.createGig(data);
    S.dirty = false;
    S.busy = false;
    openHome(saved && saved.id);
  } catch (e) {
    S.busy = false; busy(null); $('cta').disabled = false; $('sub').disabled = false;
    if (e.code === 'NO_SESSION') return openProfiles();
    oops(e);
  }
}
export function openSaved(g) {
  S.viewing = g; S.dirty = false; S.fromResult = false;
  S.gig = { concert: g.concert, role: g.role, start: g.days[0].date, memo: g.memo || '', receivedAmount: g.receivedAmount ?? null };
  S.days = g.days.length;
  S.entries = g.days.map(d => {
    if (!d.mode) return null;
    const a = d.tin ? to12(d.tin) : { t: '', ap: 'AM' }, b = d.tout ? to12(d.tout) : { t: '', ap: 'PM' };
    return { mode: d.mode, tin: d.tin, tout: d.tout, over24: !!d.over24, inT: a.t, outT: b.t, inAp: a.ap, outAp: b.ap };
  });
  openResult();
}
// 결과 화면의 삭제
export async function removeViewing() {
  if (S.busy || !S.viewing || !confirm(`'${S.viewing.concert}' 기록을 삭제할까요?`)) return;
  S.busy = true; busy($('sub'));
  try { await api.deleteGig(S.viewing.id); S.busy = false; toast('삭제했어요'); openHome(); }
  catch (e) { S.busy = false; busy(null); $('cta').disabled = false; $('sub').disabled = false; oops(e); }
}
// 저장한 일의 공연 이름·역할·시작 날짜 고치기 (일수는 그대로)
$('infoEdit').onclick = () => editGig();
