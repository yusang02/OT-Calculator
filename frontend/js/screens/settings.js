// 설정: 목록 화면 오른쪽 위 이름 pill을 누르면 열린다
// 이름 바꾸기, 프로필 색, 화면 모드, 로그아웃, 프로필 삭제(PIN 다시 확인)
import * as api from '../api.js';
import { S } from '../state.js';
import { $, show, band, replay, oops, busy, AVATAR, avatarColor, initial } from '../ui.js';
import { getTheme, setTheme } from '../theme.js';
import { openProfiles } from './profiles.js';

export function openSettings() {
  show('settings');
  renderMe();
  $('swatches').innerHTML = AVATAR.map(c =>
    `<button data-c="${c}" style="background:${c}" role="radio" aria-label="${c}"></button>`).join('');
  renderSwatches();
  renderTheme();
}
function renderMe() {
  const p = S.profile || {};
  $('setAv').style.background = avatarColor(p);
  $('setAv').textContent = initial(p);
  $('setName').textContent = p.name || '';
  $('setNameV').textContent = p.name || '';
}
function renderSwatches() {
  const cur = avatarColor(S.profile);
  $('swatches').querySelectorAll('button').forEach(b => {
    const on = b.dataset.c === cur;
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
  });
}

// ---------- 프로필 색: 누르면 바로 바뀌고, 서버 저장이 실패하면 되돌린다 ----------
$('swatches').onclick = async ev => {
  const b = ev.target.closest('button'); if (!b || S.busy) return;
  const before = S.profile, color = b.dataset.c;
  if (avatarColor(before) === color) return;
  S.profile = { ...before, color };
  renderMe(); renderSwatches(); replay($('setAv'), 'pop');
  S.busy = true;
  try { S.profile = await api.updateProfile({ color }); }
  catch (e) {
    S.profile = before; renderMe(); renderSwatches(); oops(e);
    if (e.code === 'NO_SESSION') openProfiles();
  }
  S.busy = false;
};

// ---------- 화면 모드 ----------
const MODES = ['light', 'dark', 'system'];
function renderTheme() {
  const t = getTheme();
  $('themeSeg').querySelector('.thumb').style.transform = `translateX(${MODES.indexOf(t) * 100}%)`;
  $('themeSeg').querySelectorAll('button').forEach(b => {
    const on = b.dataset.t === t;
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
  });
}
$('themeSeg').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  setTheme(b.dataset.t); renderTheme();
};

// ---------- 이름 바꾸기 ----------
$('goName').onclick = () => {
  show('rename');
  $('rnName').value = S.profile ? S.profile.name : ''; $('rnErr').textContent = '';
  $('cta').textContent = '저장';
  renderRename();
  $('rnName').focus(); $('rnName').select();
};
function renderRename() {
  const v = $('rnName').value.trim();
  $('cta').disabled = !v || v === (S.profile && S.profile.name) || S.busy;
}
$('rnName').oninput = () => { $('rnErr').textContent = ''; renderRename(); };
export async function submitRename() {
  if (S.busy) return;
  S.busy = true; renderRename(); busy($('cta'));
  try {
    S.profile = await api.updateProfile({ name: $('rnName').value });
    S.busy = false; return openSettings();
  } catch (e) {
    if (e.code === 'NO_SESSION') { S.busy = false; return openProfiles(); }
    $('rnErr').textContent = e.message;
  }
  S.busy = false; if (S.step === 'rename') { busy(null); renderRename(); }
}

// ---------- 로그아웃: 다음에 이 프로필로 들어올 때 PIN을 다시 묻는다 ----------
$('goSwitch').onclick = async () => { await api.logout(); openProfiles(); };

// ---------- 프로필 삭제: PIN을 다시 받는다 ----------
$('goDelete').onclick = () => {
  show('delprofile');
  $('dpName').textContent = S.profile ? S.profile.name : '';
  $('dpPin').value = ''; $('dpErr').textContent = '';
  $('cta').textContent = '삭제하기';
  renderDelete();
  $('dpPin').focus();
};
function renderDelete() {
  $('dpPin').value = $('dpPin').value.replace(/\D/g, '');
  $('cta').disabled = !/^\d{4}$/.test($('dpPin').value) || S.busy;
}
$('dpPin').oninput = () => { $('dpErr').textContent = ''; renderDelete(); };
export async function submitDelete() {
  if (S.busy) return;
  S.busy = true; renderDelete(); busy($('cta'));
  try {
    await api.deleteProfile($('dpPin').value);
    S.busy = false; return openProfiles();
  } catch (e) {
    if (e.code === 'NO_SESSION') { S.busy = false; return openProfiles(); }
    $('dpErr').textContent = e.status === 403 && !e.message ? 'PIN이 맞지 않아요' : e.message;
    $('dpPin').value = '';
    band($('dpPin'), 1);
  }
  S.busy = false; busy(null); renderDelete(); $('dpPin').focus();
}

