// 하루씩 출퇴근 적기
import { S, dateOf } from '../state.js';
import { calc, amt, valid12, to24, md, dow, rm, hm } from '../calc.js';
import { $, show, setBar, roll, replay, reduce } from '../ui.js';
import { openResult } from './result.js';

export function entry() {
  if (!S.entries[S.cur]) S.entries[S.cur] = { mode: null, tin: '', tout: '', inT: '', outT: '', inAp: 'AM', outAp: 'PM', over24: false };
  return S.entries[S.cur];
}
const sumBefore = i => S.entries.slice(0, i).reduce((a, e) => a + amt(e), 0);
let flying = false;
function updateRun(bump) {
  const v = sumBefore(S.cur);
  $('run').hidden = S.step !== 'day' || S.fromResult || v === 0;
  roll($('runV'), v);
  if (bump && !reduce) replay($('runV'), 'bump');
}
// 그날 금액이 상단 누적 금액으로 날아가 더해진다
function flyToRun(srcEl, value) {
  const run = $('run');
  run.hidden = false;
  const a = srcEl.getBoundingClientRect(), b = $('runV').getBoundingClientRect();
  if (reduce || !a.width) return false;
  const f = document.createElement('div');
  f.className = 'fly'; f.textContent = '+' + rm(value);
  f.style.left = a.left + 'px'; f.style.top = a.top + 'px';
  f.style.fontSize = getComputedStyle(srcEl).fontSize;
  document.body.appendChild(f);
  const fw = f.getBoundingClientRect();
  const sc = 17 / parseFloat(f.style.fontSize);
  const dx = b.left + b.width / 2 - (a.left + fw.width * sc / 2), dy = b.top - a.top;
  flying = true;
  f.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * .35}px, ${dy * .2 - 30}px) scale(${(1 + sc) / 2})`, opacity: 1, offset: .45 },
    { transform: `translate(${dx}px, ${dy}px) scale(${sc})`, opacity: .3 }
  ], { duration: 650, easing: 'cubic-bezier(.45,0,.2,1)' }).onfinish = () => { f.remove(); flying = false; updateRun(true); };
  return true;
}
export function openDay() {
  const e = entry(), n = S.cur + 1, d = dateOf(S.cur);
  $('dayEyebrow').textContent = `${n}일차` + (d ? ` ${md(d)} ${dow(d)}요일` : '');
  $('tin').value = e.inT; $('tout').value = e.outT;
  $('tinAp').textContent = e.inAp; $('toutAp').textContent = e.outAp;
  show('day');
  { const r0 = e.mode === 'time' ? calc(e) : null; S.lastOt = !!(r0 && r0.otMin); }
  renderDay();
  if (!flying) updateRun();
}
function renderDay() {
  const e = entry(), n = S.cur + 1;
  setBar(S.cur / S.days);
  document.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o.dataset.mode === e.mode));
  const r = e.mode === 'time' ? calc(e) : null;
  const wasHidden = $('preview').hidden;
  $('preview').hidden = !r;
  $('over').classList.toggle('on', !!e.over24); $('over').setAttribute('aria-pressed', !!e.over24);
  if (r) {
    const v = r.base + r.ot;
    roll($('pvV'), v, wasHidden ? v : null);
    const otStart = r.otMin > 0 && !S.lastOt;
    $('pvD').innerHTML = `${hm(r.mins)}` + (r.otMin ? `<br><span class="ot${otStart ? ' in' : ''}">OT ${hm(r.otMin)}</span>` : '');
    // OT가 처음 생기는 순간을 크게 보여 준다
    if (otStart && !reduce) { replay($('pvV'), 'pop'); replay($('preview'), 'glow'); if (navigator.vibrate) navigator.vibrate(12); }
    S.lastOt = r.otMin > 0;
  }
  ['tin', 'tout'].forEach(id => { const v = $(id).value; $(id).classList.toggle('bad', v.length === 5 && !valid12(v)); });
  $('cta').disabled = !(r || e.mode === 'full' || e.mode === 'half');
  $('cta').textContent = S.fromResult ? '수정 완료' : (n === S.days ? '결과 보기' : '다음');
}
// 숫자만 쳐도 HH:MM으로 맞춘다. 시의 첫 자리가 2~9면 앞에 0을 붙인다 (8 → 08)
function fmt(v) {
  let d = v.replace(/\D/g, '');
  if (/^[2-9]/.test(d)) d = '0' + d;
  d = d.slice(0, 4);
  return d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d;
}
function onTime(ev) {
  const el = ev.target, del = ev.inputType && ev.inputType.startsWith('delete');
  if (!del) el.value = fmt(el.value);
  sync();
  if (el.id === 'tin' && !del && valid12(el.value)) $('tout').focus();
  renderDay();
}
$('over').onclick = () => { const e = entry(); e.over24 = !e.over24; renderDay(); };
function sync() {
  const e = entry();
  e.inT = $('tin').value; e.outT = $('tout').value;
  e.inAp = $('tinAp').textContent; e.outAp = $('toutAp').textContent;
  e.tin = to24(e.inT, e.inAp); e.tout = to24(e.outT, e.outAp);
  e.mode = (e.inT || e.outT) ? 'time' : (e.mode === 'time' ? null : e.mode);
}
['tinAp', 'toutAp'].forEach(id => $(id).onclick = () => {
  $(id).textContent = $(id).textContent === 'AM' ? 'PM' : 'AM';
  sync(); renderDay();
});
$('tin').addEventListener('input', onTime);
$('tout').addEventListener('input', onTime);
// 풀타임·하프타임은 고르기만 하고, 다음 버튼으로 넘어간다
document.querySelectorAll('.opt').forEach(o => o.onclick = () => {
  const e = entry();
  e.mode = e.mode === o.dataset.mode ? null : o.dataset.mode;
  e.tin = e.tout = e.inT = e.outT = ''; e.over24 = false; $('tin').value = $('tout').value = '';
  renderDay();
});
export function nextDay() {
  const e = entry();
  if (!e.mode || !calc(e)) return;
  if (S.viewing) S.dirty = true;
  if (S.fromResult) { S.fromResult = false; openResult(); return; }
  if (S.cur < S.days - 1) {
    const src = e.mode === 'time' ? $('pvV') : document.querySelector('.opt.on');
    flyToRun(src, amt(e));
    S.cur++; openDay();
  } else openResult();
}

// 하루 화면에서 오른쪽으로 쓸면 이전으로 (빠르게 튕기면 짧게 밀어도 넘어간다)
{
  const scr = $('s-day');
  let sx = null, sy, st, drag = false, dx = 0;
  document.addEventListener('touchstart', e => {
    if (S.step !== 'day' || e.target.closest('input')) { sx = null; return; }
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now(); drag = false; dx = 0;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (sx == null) return;
    const t = e.touches[0]; dx = t.clientX - sx; const dy = t.clientY - sy;
    if (!drag) { if (dx > 12 && dx > Math.abs(dy) * 1.5) drag = true; else if (Math.abs(dy) > 12) { sx = null; return; } else return; }
    const x = Math.max(0, dx);
    scr.className = 'screen active dragging';
    scr.style.transform = `translateX(${x * .6}px)`; scr.style.opacity = 1 - Math.min(x / 600, .4);
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (sx == null || !drag) { sx = null; return; }
    const v = dx / (performance.now() - st);
    sx = null;
    scr.className = 'screen active settle';
    if (dx > 100 || (v > .5 && dx > 30)) {
      scr.style.transform = 'translateX(60%)'; scr.style.opacity = 0;
      setTimeout(() => { scr.className = 'screen active'; scr.style.transform = scr.style.opacity = ''; $('back').click(); }, 200);
    } else {
      scr.style.transform = ''; scr.style.opacity = '';
      setTimeout(() => { scr.className = 'screen active'; }, 450);
    }
  });
}
