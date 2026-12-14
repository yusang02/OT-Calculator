// 계산·날짜·형식 함수. DOM을 건드리지 않는다
import { RATE_FULL, RATE_HALF, HALF_MAX, FULL_MAX, OT_PER_MIN, EST } from './config.js';

// ---------- 날짜 ----------
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const ds = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
export const today = () => ds(new Date());
export const md = s => { const d = pd(s); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
export const dow = s => DOW[pd(s).getDay()];
export const ym = s => { const d = pd(s); return `${d.getFullYear()}년 ${d.getMonth() + 1}월`; };
export function range(a, b) {
  if (a === b) return md(a);
  const A = pd(a), B = pd(b);
  return A.getMonth() === B.getMonth() && A.getFullYear() === B.getFullYear() ? `${md(a)} – ${B.getDate()}일` : `${md(a)} – ${md(b)}`;
}

// ---------- 계산 ----------
export const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const valid = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
// 12시간제 입력 ↔ 24시간제 저장
export const valid12 = t => /^(0\d|1[0-2]):[0-5]\d$/.test(t); // 00:00도 받는다 (AM이면 자정)
export function to24(t, ap) {
  if (!valid12(t)) return '';
  let h = +t.slice(0, 2) % 12; if (ap === 'PM') h += 12;
  return String(h).padStart(2, '0') + t.slice(2);
}
export function to12(t) {
  const h = +t.slice(0, 2), ap = h < 12 ? 'AM' : 'PM';
  return { t: String(h % 12 || 12).padStart(2, '0') + t.slice(2), ap };
}
export const show12 = t => { const x = to12(t); return `${+x.t.slice(0, 2)}${x.t.slice(2)} ${x.ap}`; };
export const dur = (a, b) => { if (!valid(a) || !valid(b)) return null; let d = toMin(b) - toMin(a); if (d <= 0) d += 1440; return d; };
export function calc(e) {
  if (e.mode === 'full') return { mins: EST.full, est: true, base: RATE_FULL, ot: 0, otMin: 0, kind: '풀타임' };
  if (e.mode === 'half') return { mins: EST.half, est: true, base: RATE_HALF, ot: 0, otMin: 0, kind: '하프타임' };
  let mins = dur(e.tin, e.tout);
  if (mins != null && e.over24) mins += 1440; // 24시간 넘긴 근무: 하루로 보고 OT 계속
  if (mins == null) return null;
  if (mins <= HALF_MAX) return { mins, est: false, base: RATE_HALF, ot: 0, otMin: 0, kind: '하프타임' };
  const otMin = Math.max(0, mins - FULL_MAX);
  return { mins, est: false, base: RATE_FULL, ot: otMin * OT_PER_MIN, otMin, kind: otMin ? '풀타임 + OT' : '풀타임' };
}
// 하루 금액 (안 적은 날은 0)
export const amt = e => { const r = e && e.mode ? calc(e) : null; return r ? r.base + r.ot : 0; };
// 여러 날 합계
export function totals(entries) {
  const rs = entries.map(e => (e && e.mode ? calc(e) : null));
  const sum = f => rs.reduce((a, r) => a + (r ? f(r) : 0), 0);
  return { rs, filled: rs.filter(Boolean).length, base: sum(r => r.base), ot: sum(r => r.ot), otMin: sum(r => r.otMin), mins: sum(r => r.mins) };
}
// 아직 안 적은 날 수
export const left = g => g.days.filter(d => !d.mode).length;

// ---------- 형식 ----------
export const rm = n => 'RM ' + n.toLocaleString('en-MY');
export const hm = m => { const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h}시간 ${r}분` : `${h}시간`) : `${r}분`; };
