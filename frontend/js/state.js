// 화면들이 함께 쓰는 상태
import { addDays } from './calc.js';

export const S = { step: null, days: 5, cur: 0, entries: [], fromResult: false, profile: null, gig: null, viewing: null, editing: null, busy: false };
export const dateOf = i => S.gig && S.gig.start ? addDays(S.gig.start, i) : '';
