/*
데이터 접근은 전부 이 파일을 거친다. 서버(API_BASE)에 fetch로 요청한다.
함수 이름과 돌려주는 모양은 mock 시절과 같아서 화면 코드는 그대로 쓴다.

- PIN은 저장하지 않는다. 로그인해서 받은 token만 이 기기의 localStorage에 프로필별로 둔다.
- 보호 API가 401을 주면(token 없음/만료) 저장된 token을 지우고 code 'NO_SESSION'으로 throw → 화면이 프로필 고르기로 간다.
- 그 밖의 실패는 서버가 준 message(한국어)를 담아 throw한다.

Profile 형태: { id, name, color? }  color는 서버가 주면 쓰고, 없으면 화면이 id로 색을 정한다. 아바타 글자는 이름 첫 글자.

Gig 형태: { id, concert, role, memo, receivedAmount, days: [{ date, mode, tin, tout, over24 }], base, ot, total, createdAt }
memo는 선택(없으면 '')이고 공연 전체에 하나만 둔다.
receivedAmount는 실제로 받은 금액(RM, 숫자). 아직 안 적었으면 null.
base/ot/total은 서버가 계산한 값을 그대로 쓴다.
*/
import { API_BASE } from './config.js';

// 예전 mock 키(ot.*)와 섞이지 않게 새 키를 쓴다. 예전 mock 데이터는 읽지 않는다.
const K = { auth: 'otot.auth', session: 'otot.session' };
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const fail = (code, message) => Promise.reject(Object.assign(new Error(message), { code }));
const err = (code, message, status) => Object.assign(new Error(message), { code, status });
const pub = p => {
  const o = { id: p.id, name: p.name };
  if (p.color) o.color = p.color;
  return o;
};

// ---------- 이 기기에 저장하는 로그인 정보 ----------
// auth: { [profileId]: { token, name, color? } }, session: { profileId }
function saveToken(profile, token) {
  const a = read(K.auth, {}); a[profile.id] = { ...pub(profile), token }; delete a[profile.id].id; write(K.auth, a);
  write(K.session, { profileId: profile.id });
}
// 이름·색을 바꾸면 이 기기에 둔 프로필 정보도 같이 바꾼다
function saveProfileInfo(profile) {
  const a = read(K.auth, {}); if (!a[profile.id]) return;
  a[profile.id] = { ...pub(profile), token: a[profile.id].token }; delete a[profile.id].id; write(K.auth, a);
}
function dropToken(profileId) {
  const a = read(K.auth, {}); delete a[profileId]; write(K.auth, a);
  const s = read(K.session, null);
  if (s && s.profileId === profileId) localStorage.removeItem(K.session);
}
function session() {
  const s = read(K.session, null);
  const a = s && read(K.auth, {})[s.profileId];
  return a && a.token ? { profile: { ...a, id: s.profileId }, token: a.token } : null;
}
function need() {
  const s = session();
  if (!s) throw err('NO_SESSION', '프로필을 다시 골라주세요');
  return s;
}

// ---------- fetch 공통 ----------
const CODES = { 400: 'BAD_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 404: 'NOT_FOUND' };
async function request(method, path, { body, auth } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) headers.Authorization = 'Bearer ' + auth.token;
  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    throw err('NETWORK', '인터넷 연결을 확인해 주세요');
  }
  if (res.status === 204) return true;
  let data = null;
  try { data = await res.json(); } catch (e) { /* body 없음 */ }
  if (res.ok) return data;

  let message = data && data.message;
  // 서버에 아직 없는 주소면 API Gateway가 영어로 답한다
  if (message === 'Missing Authentication Token') message = '아직 서버에 준비되지 않은 기능이에요';
  // 보호 API의 401: token이 없거나 만료됨 → 저장된 token을 지우고 프로필 고르기로
  if (res.status === 401 && auth) {
    dropToken(auth.profile.id);
    throw err('NO_SESSION', message || '다시 로그인해 주세요', 401);
  }
  throw err(CODES[res.status] || 'SERVER', message || '문제가 생겼어요. 잠시 후 다시 해주세요', res.status);
}
const gigPath = (profileId, gigId) => `/profiles/${encodeURIComponent(profileId)}/gigs` + (gigId ? '/' + encodeURIComponent(gigId) : '');
const gigBody = gig => ({
  concert: String(gig.concert || '').trim(),
  role: String(gig.role || '').trim(),
  memo: String(gig.memo || '').trim(),
  receivedAmount: gig.receivedAmount == null ? null : Number(gig.receivedAmount),
  days: gig.days.map(d => ({ date: d.date, mode: d.mode || null, tin: d.tin || '', tout: d.tout || '', over24: !!d.over24 })),
});

// ---------- 프로필 ----------
async function listProfiles() {
  return (await request('GET', '/profiles')).map(pub);
}
// 만들고 바로 같은 PIN으로 로그인까지 해서 token을 받아 둔다
async function createProfile(name, pin) {
  name = String(name || '').trim();
  if (!name) return fail('BAD_NAME', '이름을 입력해주세요');
  if (!/^\d{4}$/.test(pin)) return fail('BAD_PIN_FORMAT', 'PIN은 숫자 4자리예요');
  const p = await request('POST', '/profiles', { body: { name, pin } });
  return verifyPin(p.id, pin);
}
async function verifyPin(profileId, pin) {
  let r;
  try {
    r = await request('POST', `/profiles/${encodeURIComponent(profileId)}/login`, { body: { pin: String(pin) } });
  } catch (e) {
    if (e.status === 401) e.code = 'BAD_PIN';
    throw e;
  }
  saveToken(r.profile, r.token);
  return { profile: pub(r.profile), token: r.token };
}
// 저장된 token이 있으면 PIN 없이 바로 들어간다 (만료됐는지는 다음 요청의 401로 알게 된다)
function hasSavedPin(profileId) {
  const a = read(K.auth, {})[profileId];
  return !!(a && a.token);
}
async function useSavedPin(profileId) {
  if (!hasSavedPin(profileId)) return fail('NO_TOKEN', 'PIN을 입력해주세요');
  write(K.session, { profileId });
  return pub(session().profile);
}
async function currentProfile() {
  const s = session();
  return s ? pub(s.profile) : null;
}
// 프로필 바꾸기: 지금 세션만 닫는다 (저장된 token은 그대로)
async function leaveProfile() {
  localStorage.removeItem(K.session);
  return true;
}
// 로그아웃: 이 기기에 둔 token까지 지워서 다음에 들어올 때 PIN을 다시 묻는다
async function logout() {
  const s = read(K.session, null);
  if (s) dropToken(s.profileId);
  localStorage.removeItem(K.session);
  return true;
}

// ---------- 설정: 이름·색 바꾸기, 프로필 삭제 ----------
// PATCH /profiles/{id}  body: 바꿀 것만 { name?, color? }  → 바뀐 프로필
async function updateProfile(fields) {
  const s = need();
  const body = {};
  if (fields.name !== undefined) {
    body.name = String(fields.name || '').trim();
    if (!body.name) return fail('BAD_NAME', '이름을 입력해주세요');
  }
  if (fields.color !== undefined) body.color = fields.color;
  const p = pub(await request('PATCH', `/profiles/${encodeURIComponent(s.profile.id)}`, { auth: s, body }));
  saveProfileInfo(p);
  return p;
}
// DELETE /profiles/{id}  body: { pin }  PIN이 틀리면 서버는 403을 준다 (401은 token 만료로 쓰므로)
async function deleteProfile(pin) {
  const s = need();
  if (!/^\d{4}$/.test(pin)) return fail('BAD_PIN_FORMAT', 'PIN은 숫자 4자리예요');
  await request('DELETE', `/profiles/${encodeURIComponent(s.profile.id)}`, { auth: s, body: { pin: String(pin) } });
  dropToken(s.profile.id);
  return true;
}

// ---------- 일 기록 ----------
async function listGigs() {
  const s = need();
  return request('GET', gigPath(s.profile.id), { auth: s }); // 서버가 최신순으로 준다
}
async function getGig(id) {
  const s = need();
  return request('GET', gigPath(s.profile.id, id), { auth: s });
}
async function createGig(gig) {
  const s = need();
  if (!gig || !String(gig.concert || '').trim() || !String(gig.role || '').trim() || !Array.isArray(gig.days) || !gig.days.length)
    return fail('BAD_GIG', '저장할 내용이 비어 있어요');
  return request('POST', gigPath(s.profile.id), { auth: s, body: gigBody(gig) });
}
// 여러 날 일을 날마다 이어서 적을 수 있게 날짜별 기록을 바꾼다 (합계는 서버가 다시 계산)
async function updateGig(id, gig) {
  const s = need();
  if (!gig || !Array.isArray(gig.days) || !gig.days.length) return fail('BAD_GIG', '저장할 내용이 비어 있어요');
  const body = gigBody(gig);
  if (!body.concert) delete body.concert;
  if (!body.role) delete body.role;
  return request('PUT', gigPath(s.profile.id, id), { auth: s, body });
}
async function deleteGig(id) {
  const s = need();
  return request('DELETE', gigPath(s.profile.id, id), { auth: s });
}

export {
  listProfiles, createProfile, verifyPin, hasSavedPin, useSavedPin, currentProfile, leaveProfile, logout,
  updateProfile, deleteProfile,
  listGigs, getGig, createGig, updateGig, deleteGig,
};
