// 프로필 고르기, 새 프로필, PIN
import * as api from '../api.js';
import { S } from '../state.js';
import { $, esc, show, band } from '../ui.js';
import { openHome } from './home.js';

const AVATAR = ['#3182f6', '#00b386', '#f59f00', '#8b5cf6', '#f0597a', '#14b8c4'];

export async function openProfiles() {
  S.profile = null;
  let list;
  try { list = await api.listProfiles(); } catch (e) {
    // 서버에 못 닿으면 빈 화면에 멈추지 않고 이유와 다시 시도 버튼을 보여준다
    show('profiles');
    $('profiles').innerHTML = `
      <div class="pf-err">
        <p>${esc(e.message || '프로필을 불러오지 못했어요')}</p>
        <button id="retryProfiles">다시 시도</button>
      </div>`;
    return;
  }
  show('profiles');
  $('profiles').innerHTML = list.map((p, i) => `
    <button class="pf" data-id="${esc(p.id)}" data-name="${esc(p.name)}">
      <span class="av" style="background:${AVATAR[i % AVATAR.length]}">${esc([...p.name][0] || '?')}</span>
      <span class="nm">${esc(p.name)}</span>
    </button>`).join('') + `
    <button class="pf add" id="addProfile"><span class="av">+</span><span class="nm">새 프로필</span></button>`;
}
$('profiles').onclick = async ev => {
  if (ev.target.closest('#retryProfiles')) return openProfiles();
  const b = ev.target.closest('.pf'); if (!b) return;
  if (b.id === 'addProfile') return openNewProfile();
  const p = { id: b.dataset.id, name: b.dataset.name };
  if (api.hasSavedPin(p.id)) {
    try { S.profile = await api.useSavedPin(p.id); return openHome(); } catch (e) { /* PIN 다시 받기 */ }
  }
  openPin(p);
};

function openNewProfile() {
  show('newprofile');
  $('npName').value = ''; $('npPin').value = ''; $('npErr').textContent = '';
  $('cta').textContent = '만들기';
  renderNewProfile();
  $('npName').focus();
}
function renderNewProfile() {
  $('npPin').value = $('npPin').value.replace(/\D/g, '');
  $('cta').disabled = !($('npName').value.trim() && /^\d{4}$/.test($('npPin').value)) || S.busy;
}
$('npName').oninput = renderNewProfile;
$('npPin').oninput = renderNewProfile;
export async function submitNewProfile() {
  if (S.busy) return;
  S.busy = true; renderNewProfile();
  try {
    const { profile } = await api.createProfile($('npName').value, $('npPin').value);
    S.profile = profile; openHome();
  } catch (e) { $('npErr').textContent = e.message; }
  S.busy = false; if (S.step === 'newprofile') renderNewProfile();
}

// PIN은 이 기기에서 처음 한 번만 묻는다
function openPin(p) {
  S.pinFor = p;
  show('pin');
  $('pinName').textContent = p.name;
  $('pin').value = ''; $('pinErr').textContent = '';
  $('cta').textContent = '확인';
  renderPin();
  $('pin').focus();
}
function renderPin() {
  $('pin').value = $('pin').value.replace(/\D/g, '');
  $('cta').disabled = !/^\d{4,}$/.test($('pin').value) || S.busy;
}
$('pin').oninput = () => { $('pinErr').textContent = ''; renderPin(); };
export async function submitPin() {
  if (S.busy) return;
  S.busy = true; renderPin();
  try {
    const { profile } = await api.verifyPin(S.pinFor.id, $('pin').value);
    S.profile = profile; S.busy = false; return openHome();
  } catch (e) {
    $('pinErr').textContent = e.message;
    $('pin').value = '';
    band($('pin'), 1); band($('pin'), -1);
  }
  S.busy = false; renderPin(); $('pin').focus();
}
$('switch').onclick = async () => { await api.leaveProfile(); openProfiles(); };
