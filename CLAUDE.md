# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트

새달 — 생리 주기를 기록하고 다음 생리·가임기·배란일을 예측하는 모바일 우선 PWA.
배포: GitHub Pages `https://winter-groove.github.io/saedal/` (푸시하면 Actions가 자동 배포).
글로벌 주기 추적 앱(Flo·Clue)의 기능 구성을 벤치마킹한 **오리지널 구현** — 타 앱의 문구·그래픽을 복제해 넣지 말 것. UI 문구는 전부 한국어.

## 명령어

```bash
npm run dev        # 개발 서버 (http://localhost:5173)
npm test           # Vitest 단위 테스트 전체 실행
npx vitest run src/lib/cycle.test.ts   # 단일 테스트 파일
npx tsc --noEmit   # 타입체크만
npm run build      # tsc 타입체크 + 프로덕션 빌드 → dist/
```

## 아키텍처

- **런타임 의존성은 react/react-dom 뿐.** 날짜 유틸, SVG 차트, 상태관리 모두 직접 구현되어 있다. 라이브러리 추가 전에 기존 유틸로 가능한지 먼저 확인.
- **데이터는 localStorage 전용** (`saedal.v1` 키, `src/lib/storage.ts` — 옛 키 `mycycle.v1`은 load 시 자동 이전). 서버 전송 없음이 제품 원칙(프라이버시) — 네트워크로 기록을 내보내는 코드를 추가하지 말 것. 스키마 변경 시 `isValidData`와 버전 마이그레이션을 함께 고려.
- **날짜는 로컬 기준 `"YYYY-MM-DD"` 문자열(`DateKey`)로만 다룬다.** 제로 패딩 덕에 문자열 비교가 곧 날짜 비교. Date 객체 변환은 `src/lib/dates.ts`의 `fromKey`/`toKey`만 사용(정오 기준으로 생성해 시간대 밀림 방지). `toISOString()` 금지 — UTC 변환으로 날짜가 하루 밀린다.
- **도메인 로직은 `src/lib/cycle.ts`의 순수 함수에 격리.** 데이터 흐름: `periodDays`(날짜→생리량 dict) → `getRuns`(연속일 묶어 생리 단위로) → `predict`(최근 6주기 평균, 15~90일 밖 이상치 제외) → `getStatus`(오늘의 단계/D-day) + `buildDayMap`(달력용 날짜 분류, 우선순위: 실제 생리 > 배란 > 가임기 > 예정). 배란일 = 예정일 − 황체기(설정값). UI 컴포넌트에서 직접 주기 계산하지 말고 여기에 함수를 추가할 것. 엔진 수정 시 `src/lib/cycle.test.ts` 갱신 필수.
- **상태는 `App.tsx`의 `AppContext` 하나.** 컴포넌트는 `useApp()` 훅으로 데이터와 액션(setPeriodDay, startPeriod 등)을 받는다. 파생값(runs/pred/status/dayMap)은 App에서 useMemo로 계산되어 내려온다.
- "생리 시작" 버튼은 예상 기간만큼 자동 기록하며 이후 날짜에 `auto: true` 플래그를 남긴다 — "생리 끝"이 오늘 이후 날짜를 지울 때 이 구간을 걷어낸다.

## UI 규칙

- 색은 `src/styles.css`의 `:root` 토큰만 사용. 차트/달력 팔레트(생리 핑크 `#E8507E` · 가임기 시안 `#00A2C7`)는 색각이상(CVD) 검증을 통과한 조합 — 데이터 표시용 색을 새로 추가하면 dataviz 스킬의 검증기로 확인할 것.
- 색만으로 의미를 전달하지 않는다: 생리 예정일=점선 테두리, 배란일=진한 단계+마커, 달력엔 범례 유지.
- 예측·건강 팁 문구에는 "의료적 조언이 아님" 고지를 유지한다.
