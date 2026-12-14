# 통역 OT 계산기

통역 일당 + OT 계산기. 빌드 없이 `index.html` + `api.js`로 동작합니다.

## 화면
프로필 고르기 → (처음 한 번) PIN → 일한 기록 목록 → + 새 일 (콘서트·역할·시작 날짜) → 일수 → 하루씩 출퇴근 → 결과 → 저장

## 데이터
- 저장·조회는 모두 `api.js`의 함수(`listGigs`, `getGig`, `createGig`, `deleteGig`, `verifyPin`, `createProfile` 등)를 거칩니다.
- 지금은 백엔드가 없어 localStorage mock입니다. 데이터는 그 기기의 브라우저에만 남습니다.
- 서버가 생기면 `api.js`의 함수 안쪽만 fetch로 바꾸면 됩니다.
- 역할 목록은 `index.html` 스크립트 맨 위 `ROLES` 배열에서 관리합니다.

## 계산 기준
- 5시간 이하: 하프타임 RM 225
- 5시간 초과 ~ 10시간: 풀타임 RM 450
- 10시간 초과: RM 450 + 초과 1분당 RM 1
- 퇴근 시간이 출근 시간보다 이르면 자정을 넘긴 근무로 계산

시간 대신 "풀타임/하프타임"만 고른 날은 금액만 반영하고, 통계의 총 근무시간에는 각각 10시간/5시간으로 추정해 넣습니다.

## 배포 (GitHub Pages)
1. Settings → Pages → Source를 **GitHub Actions**로 설정
2. `main`에 push하면 `.github/workflows/pages.yml`이 자동 배포
