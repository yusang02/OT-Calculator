// 화면 모드: 'light' | 'dark' | 'system'. 이 기기에만 저장한다 (서버 X)
// 첫 적용은 index.html 맨 위 짧은 script가 하고, 여기서는 바꿀 때만 쓴다.
const KEY = 'otot.theme';
const BG = { light: '#ffffff', dark: '#17171c' };

export function getTheme() {
  const t = localStorage.getItem(KEY);
  return t === 'light' || t === 'dark' ? t : 'system';
}
export function setTheme(t) {
  if (t === 'light' || t === 'dark') { localStorage.setItem(KEY, t); document.documentElement.dataset.theme = t; }
  else { localStorage.removeItem(KEY); delete document.documentElement.dataset.theme; }
  applyBarColor();
}
// 휴대폰 위쪽 상태 표시줄 색도 맞춘다
function applyBarColor() {
  const t = getTheme();
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
    const own = m.media.includes('dark') ? 'dark' : 'light';
    m.content = BG[t === 'system' ? own : t];
  });
  // 아이폰 홈 화면 앱의 상태 표시줄(다음에 열 때 적용)
  const bar = document.getElementById('iosBar');
  if (bar) bar.content = (t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)) ? 'black' : 'default';
}
applyBarColor();
