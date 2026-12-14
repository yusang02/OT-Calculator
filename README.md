# OTOT

통역 일당과 OT를 기록하고 계산하는 웹앱. 프론트엔드는 빌드 도구 없이 ES modules로 동작합니다.

## 폴더 구조
```
frontend/            GitHub Pages로 배포되는 웹앱
  index.html         화면 마크업
  css/style.css      스타일
  js/
    main.js          시작점, 화면 전환 (다음·뒤로 버튼, Enter)
    config.js        역할 목록(ROLES), 일당, OT 기준 상수
    calc.js          계산·날짜·형식 함수 (DOM을 건드리지 않음)
    api.js           데이터 저장·조회
    state.js         화면들이 함께 쓰는 상태
    ui.js            숫자 굴리기, 알림, 모션 같은 공통 UI
    screens/         profiles, home, new-gig, day, result 화면
backend/             서버 자리 (지금은 빈 파일만 있음)
  serverless.yml, serverless.data.yml, serverless.layer.yml, serverless.param.yml
  functions/profiles/handler.py
  functions/gigs/handler.py
  layers/common/python/  calc.py, auth.py, db.py
  tests/test_calc.py
  requirements.txt
```

## 로컬에서 실행
ES modules는 파일을 더블클릭해서(`file://`) 열면 브라우저가 막기 때문에, 간단한 서버로 엽니다.
```
cd frontend && python -m http.server
```
그다음 브라우저에서 http://localhost:8000 을 엽니다.

## 화면
프로필 고르기 → (처음 한 번) PIN → 일한 기록 목록 → + 새 일 (콘서트·역할·시작 날짜) → 일수 → 하루씩 출퇴근 → 결과 → 저장

## 데이터
- 저장·조회는 모두 `frontend/js/api.js`의 함수(`listGigs`, `getGig`, `createGig`, `deleteGig`, `verifyPin`, `createProfile` 등)를 거칩니다.
- 지금은 백엔드가 없어 localStorage mock입니다. 데이터는 그 기기의 브라우저에만 남습니다.
- 서버가 생기면 `api.js`의 함수 안쪽만 fetch로 바꾸면 됩니다.
- 역할 목록과 일당·OT 기준은 `frontend/js/config.js`에서 관리합니다.

## 계산 기준
- 5시간 이하: 하프타임 RM 225
- 5시간 초과 ~ 10시간: 풀타임 RM 450
- 10시간 초과: RM 450 + 초과 1분당 RM 1
- 퇴근 시간이 출근 시간보다 이르면 자정을 넘긴 근무로 계산

시간 대신 "풀타임/하프타임"만 고른 날은 금액만 반영하고, 통계의 총 근무시간에는 각각 10시간/5시간으로 추정해 넣습니다.

## 배포 (GitHub Pages)
1. Settings → Pages → Source를 **GitHub Actions**로 설정
2. `main`에 push하면 `.github/workflows/pages.yml`이 `frontend/` 폴더만 자동 배포
