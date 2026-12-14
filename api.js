/*
  데이터 접근은 전부 이 파일을 거친다.
  지금은 백엔드가 없어서 localStorage에 저장하는 mock이다.
  서버가 생기면 각 함수 안쪽만 fetch 호출로 바꾸면 되도록, 모든 함수는 Promise를 돌려준다.

  주의: mock은 이 기기의 브라우저 안에만 저장된다. PIN은 해시로 저장하지만,
  같은 기기를 쓰는 사람이 개발자 도구로 데이터를 볼 수 있으니 진짜 보안은 서버가 생긴 뒤에 맡긴다.

  Gig 형태: { id, concert, role, days: [{ date, mode, tin, tout, over24 }], base, ot, total }
*/
(function () {
  const K = { profiles: 'ot.profiles', gigs: 'ot.gigs', tokens: 'ot.tokens', session: 'ot.session' };
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const later = v => new Promise(r => setTimeout(() => r(v), 80)); // 네트워크처럼 비동기로
  const fail = (code, message) => Promise.reject(Object.assign(new Error(message), { code }));

  async function hash(pin, salt) {
    const s = salt + ':' + pin;
    if (crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    return 'plain:' + s; // 보안 컨텍스트가 아닌 환경용 대체값
  }
  const pub = p => ({ id: p.id, name: p.name });

  // 이 기기에서 PIN을 한 번 맞힌 프로필은 토큰을 저장해 두고 다시 묻지 않는다
  function saveToken(profileId, token) {
    const t = read(K.tokens, {}); t[profileId] = token; write(K.tokens, t);
    write(K.session, { profileId, token });
  }
  function session() {
    const s = read(K.session, null);
    if (!s) return null;
    const p = read(K.profiles, []).find(x => x.id === s.profileId);
    return p && p.tokens.includes(s.token) ? { profile: p, token: s.token } : null;
  }
  function need() {
    const s = session();
    if (!s) throw Object.assign(new Error('프로필을 다시 골라주세요'), { code: 'NO_SESSION' });
    return s;
  }
  function issue(profiles, p) {
    const token = uid();
    p.tokens.push(token);
    write(K.profiles, profiles);
    saveToken(p.id, token);
    return token;
  }

  // ---------- 프로필 ----------
  async function listProfiles() {
    return later(read(K.profiles, []).map(pub));
  }
  async function createProfile(name, pin) {
    name = String(name || '').trim();
    if (!name) return fail('BAD_NAME', '이름을 입력해주세요');
    if (!/^\d{4}$/.test(pin)) return fail('BAD_PIN_FORMAT', 'PIN은 숫자 4자리예요');
    const profiles = read(K.profiles, []);
    const salt = uid();
    const p = { id: uid(), name, salt, pinHash: await hash(pin, salt), tokens: [], createdAt: Date.now() };
    profiles.push(p);
    const token = issue(profiles, p);
    return later({ profile: pub(p), token });
  }
  async function verifyPin(profileId, pin) {
    const profiles = read(K.profiles, []);
    const p = profiles.find(x => x.id === profileId);
    if (!p) return fail('NOT_FOUND', '프로필을 찾을 수 없어요');
    if ((await hash(pin, p.salt)) !== p.pinHash) return fail('BAD_PIN', 'PIN이 맞지 않아요');
    const token = issue(profiles, p);
    return later({ profile: pub(p), token });
  }
  // 저장된 토큰이 있으면 PIN 없이 바로 들어간다
  function hasSavedPin(profileId) {
    const t = read(K.tokens, {})[profileId];
    const p = read(K.profiles, []).find(x => x.id === profileId);
    return !!(t && p && p.tokens.includes(t));
  }
  async function useSavedPin(profileId) {
    if (!hasSavedPin(profileId)) return fail('NO_TOKEN', 'PIN을 입력해주세요');
    write(K.session, { profileId, token: read(K.tokens, {})[profileId] });
    return later(pub(session().profile));
  }
  async function currentProfile() {
    const s = session();
    return later(s ? pub(s.profile) : null);
  }
  // 프로필 바꾸기: 지금 세션만 닫는다 (저장된 PIN은 그대로)
  async function leaveProfile() {
    localStorage.removeItem(K.session);
    return later(true);
  }

  // ---------- 일 기록 ----------
  const strip = g => ({ id: g.id, concert: g.concert, role: g.role, days: g.days, base: g.base, ot: g.ot, total: g.total, createdAt: g.createdAt });
  async function listGigs() {
    const { profile } = need();
    const gigs = read(K.gigs, []).filter(g => g.profileId === profile.id);
    gigs.sort((a, b) => (b.days[0] && b.days[0].date || '').localeCompare(a.days[0] && a.days[0].date || '') || b.createdAt - a.createdAt);
    return later(gigs.map(strip));
  }
  async function getGig(id) {
    const { profile } = need();
    const g = read(K.gigs, []).find(x => x.id === id && x.profileId === profile.id);
    return g ? later(strip(g)) : fail('NOT_FOUND', '기록을 찾을 수 없어요');
  }
  async function createGig(gig) {
    const { profile } = need();
    if (!gig || !String(gig.concert || '').trim() || !String(gig.role || '').trim() || !Array.isArray(gig.days) || !gig.days.length)
      return fail('BAD_GIG', '저장할 내용이 비어 있어요');
    const g = {
      id: uid(), profileId: profile.id, createdAt: Date.now(),
      concert: gig.concert.trim(), role: gig.role.trim(),
      days: gig.days.map(d => ({ date: d.date, mode: d.mode || null, tin: d.tin || '', tout: d.tout || '', over24: !!d.over24 })),
      base: gig.base, ot: gig.ot, total: gig.total,
    };
    const gigs = read(K.gigs, []); gigs.push(g); write(K.gigs, gigs);
    return later(strip(g));
  }
  // 여러 날 일을 날마다 이어서 적을 수 있게 날짜별 기록과 합계를 바꾼다
  async function updateGig(id, gig) {
    const { profile } = need();
    const gigs = read(K.gigs, []);
    const g = gigs.find(x => x.id === id && x.profileId === profile.id);
    if (!g) return fail('NOT_FOUND', '기록을 찾을 수 없어요');
    if (!gig || !Array.isArray(gig.days) || !gig.days.length) return fail('BAD_GIG', '저장할 내용이 비어 있어요');
    g.days = gig.days.map(d => ({ date: d.date, mode: d.mode || null, tin: d.tin || '', tout: d.tout || '', over24: !!d.over24 }));
    g.base = gig.base; g.ot = gig.ot; g.total = gig.total; g.updatedAt = Date.now();
    write(K.gigs, gigs);
    return later(strip(g));
  }
  async function deleteGig(id) {
    const { profile } = need();
    const gigs = read(K.gigs, []);
    const next = gigs.filter(g => !(g.id === id && g.profileId === profile.id));
    if (next.length === gigs.length) return fail('NOT_FOUND', '기록을 찾을 수 없어요');
    write(K.gigs, next);
    return later(true);
  }

  window.api = {
    listProfiles, createProfile, verifyPin, hasSavedPin, useSavedPin, currentProfile, leaveProfile,
    listGigs, getGig, createGig, updateGig, deleteGig,
  };
})();
