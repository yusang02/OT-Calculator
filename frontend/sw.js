/*
홈 화면에 추가한 앱이 인터넷 없이도 열리게 하는 서비스워커.

- 이 사이트의 파일(html·css·js·아이콘)만 다룬다. 늘 인터넷에서 먼저 받아 최신으로 쓰고,
  받은 걸 저장해 두었다가 인터넷이 끊겼을 때만 저장본을 꺼낸다. 그래서 배포하면 다음 실행부터 바로 새 화면이 나온다.
- 서버 API(일한 기록·프로필)와 환율은 손대지 않는다. 오래된 기록이 보이면 안 되므로 저장하지 않고,
  끊겼을 때는 화면이 "인터넷에 연결되어 있지 않아요"와 "다시 시도"를 보여 준다.
- 글꼴(Pretendard)은 주소에 버전이 박혀 있어 바뀌지 않으므로 저장본을 먼저 쓴다.
- 파일을 새로 추가하면 SHELL에도 넣어 주세요(안 넣어도 한 번 열면 저장된다). 크게 바꾸면 VERSION을 올린다.
*/
const VERSION = 'otot-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './js/api.js',
  './js/calc.js',
  './js/config.js',
  './js/fx.js',
  './js/main.js',
  './js/screens/day.js',
  './js/screens/home.js',
  './js/screens/new-gig.js',
  './js/screens/profiles.js',
  './js/screens/result.js',
  './js/screens/settings.js',
  './js/state.js',
  './js/theme.js',
  './js/ui.js',
];
const FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 글꼴: 저장본 먼저
  if (url.href.startsWith(FONT)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // API·환율 등 다른 주소는 그냥 인터넷으로
  if (url.origin !== self.location.origin) return;

  // 이 사이트 파일: 인터넷 먼저, 끊기면 저장본
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
