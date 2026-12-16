// 시작점과 화면 전환: 아래 버튼(다음·보조), 뒤로, Enter 키
import * as api from './api.js';
import { S } from './state.js';
import { calc } from './calc.js';
import { $ } from './ui.js';
import { openProfiles, submitNewProfile, submitPin } from './screens/profiles.js';
import { openHome } from './screens/home.js';
import { newGig, openGig, openDays, startDays, finishEdit, cancelEdit } from './screens/new-gig.js';
import { entry, openDay, nextDay } from './screens/day.js';
import { openResult, save, removeViewing } from './screens/result.js';
import { openSettings, submitRename, submitDelete } from './screens/settings.js';

$('cta').onclick = () => {
  if ($('cta').disabled) return;
  if (S.step === 'gig' && S.editing) return finishEdit();  // 저장한 일의 이름·역할 고치기
  ({
    newprofile: submitNewProfile,
    pin: submitPin,
    rename: submitRename,
    delprofile: submitDelete,
    home: newGig,
    gig: openDays,
    days: startDays,
    day: nextDay,
    result: () => {
      if (!S.viewing || S.dirty) return save();
      const i = S.entries.findIndex(e => !e || !e.mode);
      if (i < 0) return openHome();
      S.cur = i; S.fromResult = false; openDay();
    },
  }[S.step] || (() => {}))();
};

// 하루 화면에서는 "여기까지 저장", 저장한 결과에서는 "삭제"
$('sub').onclick = async () => {
  if (S.step === 'day') {
    const e = entry();
    if (!e.mode || !calc(e)) S.entries[S.cur] = null;  // 덜 적은 오늘은 비워 둔다
    return save($('sub'));
  }
  return removeViewing();
};

$('back').onclick = () => {
  if (S.step === 'gig' && S.editing) return cancelEdit();
  switch (S.step) {
    case 'home': return api.leaveProfile().then(openProfiles);  // 목록에서 뒤로: 프로필 고르기로
    case 'newprofile': case 'pin': return openProfiles();
    case 'gig': case 'settings': case 'loading': return openHome();
    case 'rename': case 'delprofile': return openSettings();
    case 'days': return openGig();
    case 'result':
      if (S.viewing) return openHome();
      S.cur = S.days - 1; return openDay();
    case 'day':
      if (S.fromResult) { S.fromResult = false; return openResult(); }
      if (S.viewing) return openResult();  // 저장한 일을 이어서 적던 중이면 상세로
      if (S.cur > 0) { S.cur--; return openDay(); }
      return openDays();
  }
};

$('switch').onclick = openSettings;  // 목록 오른쪽 위 이름 pill → 설정

document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && !$('cta').disabled && !$('ctaWrap').hidden && S.step !== 'result' && S.step !== 'home') $('cta').click();
});

// 시작: 이 기기에서 들어가 있던 프로필이 있으면 바로 목록으로
(async () => {
  S.profile = await api.currentProfile();
  if (S.profile) openHome(); else openProfiles();
})();

// 홈 화면에 추가한 앱이 인터넷 없이도 열리게 (sw.js). https나 내 컴퓨터(localhost)에서만 된다
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
