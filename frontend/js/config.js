// 맡은 역할 목록. 새 역할은 여기에만 추가하면 된다 ("직접 입력"은 화면에서 자동으로 붙는다)
export const ROLES = ['Production - Stage', 'Production - Laser', 'Entourage - Part C'];

// 일당과 OT 기준
export const RATE_FULL = 450, RATE_HALF = 225;
export const HALF_MAX = 5 * 60, FULL_MAX = 10 * 60, OT_PER_MIN = 1;
export const EST = { full: 10 * 60, half: 5 * 60 }; // 통계용: 시간 없이 고른 날
export const MAX_DAYS = 31;

// 서버 주소 (끝에 / 없이)
export const API_BASE = 'https://r3uvq718jk.execute-api.ap-southeast-1.amazonaws.com/dev';
