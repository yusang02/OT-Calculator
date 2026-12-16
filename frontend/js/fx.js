// 링깃 → 원화 환율. 키 없는 무료 API에서 하루 한 번 받아 이 기기에 저장한다 (서버 X)
// 받아오지 못하면 null을 돌려주고, 화면은 원화 줄을 숨긴다.
const KEY = 'otot.fx';
const FRESH = 12 * 3600e3;    // 이보다 새것이면 다시 받지 않는다
const STALE = 7 * 24 * 3600e3; // 인터넷이 안 될 때 이만큼 지난 값까지는 쓴다
const SOURCES = [
  ['https://api.frankfurter.dev/v1/latest?base=MYR&symbols=KRW', j => [j.rates.KRW, j.date]],
  ['https://open.er-api.com/v6/latest/MYR', j => [j.rates.KRW, new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10)]],
];

function cached() {
  try { const c = JSON.parse(localStorage.getItem(KEY)); return c && c.rate > 0 ? c : null; } catch { return null; }
}
let pending = null;
// { rate, date } (date는 'YYYY-MM-DD' 환율 기준일) 또는 null
export function getRate() {
  const c = cached();
  if (c && Date.now() - c.at < FRESH) return Promise.resolve(c);
  return pending ||= (async () => {
    for (const [url, pick] of SOURCES) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const [rate, date] = pick(await res.json());
        if (!(rate > 0)) continue;
        const v = { rate, date, at: Date.now() };
        localStorage.setItem(KEY, JSON.stringify(v));
        return v;
      } catch { /* 다음 곳에서 받아 본다 */ }
    }
    return c && Date.now() - c.at < STALE ? c : null;
  })().finally(() => { pending = null; });
}
// ₩ 1,000원 단위로 반올림
export const won = n => '₩' + (Math.round(n / 1000) * 1000).toLocaleString('ko-KR');
