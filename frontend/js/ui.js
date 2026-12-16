// 공통 UI: 화면 보이기, 숫자 굴리기, 알림, 모션
import { S } from './state.js';
import { rm } from './calc.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 불러오기 ----------
// 빠르면 빈 모양(skeleton) 없이 바로 보여 주고, 느릴 때만 보여 준다. 깜빡임을 막는 흔한 방법:
// 300ms 안에 오면 skeleton을 아예 안 띄우고, 한 번 띄웠으면 최소 400ms는 둔다.
export async function loading(promise, showSkeleton, { delay = 300, min = 400 } = {}) {
  let shownAt = 0;
  const t = setTimeout(() => { shownAt = Date.now(); showSkeleton(); }, delay);
  try { return await promise; }
  finally {
    clearTimeout(t);
    if (shownAt) { const wait = min - (Date.now() - shownAt); if (wait > 0) await new Promise(r => setTimeout(r, wait)); }
  }
}

// ---------- 모션 ----------
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COL = '<span class="col">' + [...'0123456789'].map(d => `<span>${d}</span>`).join('') + '</span>';
// 자릿수별로 굴러가는 숫자. 늘면 왼쪽 자리부터 위로, 줄면 오른쪽 자리부터 아래로
export function roll(el, n, from, f = rm) {
  const old = from != null ? from : (el.dataset.v != null ? +el.dataset.v : n);
  el.dataset.v = n;
  el.setAttribute('aria-label', f(n));
  el.classList.add('roll');
  const next = [...f(n)], prev = [...f(old)], up = n >= old;
  el.innerHTML = next.map((c, i) => {
    if (!/\d/.test(c)) return `<span class="rc">${c}</span>`;
    const pc = prev[prev.length - (next.length - i)];
    const p = /\d/.test(pc || '') ? +pc : 0;
    return `<span class="rd" data-to="${c}">${COL.replace('class="col"', `class="col" style="transform:translateY(${-p * 10}%)"`)}</span>`;
  }).join('');
  const cols = [...el.querySelectorAll('.rd')];
  const go = () => cols.forEach((rd, i) => {
    const col = rd.firstChild, k = up ? i : cols.length - 1 - i;
    col.classList.add('go'); col.style.transitionDelay = (k * 40) + 'ms';
    col.style.transform = `translateY(${-rd.dataset.to * 10}%)`;
  });
  if (reduce) { cols.forEach(rd => rd.firstChild.style.transform = `translateY(${-rd.dataset.to * 10}%)`); return 0; }
  el.offsetWidth; requestAnimationFrame(go);
  return 700 + cols.length * 40;
}
export function replay(el, cls) { el.classList.remove(cls); el.offsetWidth; el.classList.add(cls); }
export function band(el, dir) {
  if (reduce) return;
  el.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 14}px)`, offset: .3 }, { transform: `translateX(${-dir * 4}px)`, offset: .65 }, { transform: 'translateX(0)' }],
    { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

// ---------- 프로필 아바타 ----------
// 고를 수 있는 색. 서버에 색이 없으면 id로 하나를 정해서 늘 같은 색이 나온다
export const AVATAR = ['#3182f6', '#00b386', '#f59f00', '#8b5cf6', '#f0597a', '#14b8c4', '#ff7a2f', '#6b7684'];
export function avatarColor(p) {
  if (p && AVATAR.includes(p.color)) return p.color;
  let h = 0; for (const c of String(p && p.id || '')) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return AVATAR[h % 6];  // 예전 6색 안에서
}
export const initial = p => [...String(p && p.name || '')][0] || '?';

// ---------- 공통 ----------
const FLOW = ['gig', 'days', 'day'];
export function show(step) {
  S.step = step;
  if (step !== 'home') $('toast').classList.remove('show');  // 알림이 다음 화면 버튼과 겹치지 않게
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + step));
  $('back').hidden = step === 'profiles';
  if (step !== 'day') $('run').hidden = true;
  $('switch').hidden = step !== 'home';
  $('sub').hidden = !((step === 'result' && S.viewing) || step === 'day');
  $('sub').textContent = step === 'day' ? '여기까지 저장' : '삭제';
  $('ctaWrap').hidden = step === 'profiles' || step === 'settings' || step === 'loading';
  $('cta').classList.toggle('danger', step === 'delprofile');
  $('barWrap').classList.toggle('off', !(FLOW.includes(step) || (step === 'result' && !S.viewing)));
  $('cta').disabled = false;
  window.scrollTo(0, 0);
}
export const setBar = p => $('bar').style.width = (p * 100) + '%';
let toastT;
export function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2500); }
export const oops = err => toast(err && err.message ? err.message : '문제가 생겼어요. 다시 해주세요');
