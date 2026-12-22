# AI-ledger

**LLM 대화형 가계부** 프로젝트입니다.  
채팅하듯 자연어로 지출/수입을 입력하면 Gemini API가 날짜·카테고리·금액·결제수단을 자동으로 구조화해 공유 가계부에 기록해 줍니다.

- **개발 블로그**: https://wooseok94.github.io/
- **기획 & 아키텍처 글**: [LLM 대화형 가계부 AI-ledger 기획 및 아키텍처 설계](https://wooseok94.github.io/blog/ai-ledger-architecture-plan/)

> **AI 협업 표기 (Built with Google Gemini)**  
> 이 프로젝트는 **Google Gemini (Antigravity)**와 협업하여 개발하고 있습니다.  
> Git 커밋 히스토리에서 AI가 생성/수정한 커밋은 `Co-authored-by: Gemini (Antigravity)`로 표기되며, 작성자(`wooseok`)가 직접 수정한 커밋은 단독 커밋으로 남아 기여 내역이 투명하게 구분됩니다.

---

## 모노레포 구조

```text
AI-ledger/
├── backend/    # Java 21 + Spring Boot (Gradle) REST API 서버
├── frontend/   # React + TypeScript + Vite 모바일 웹앱 (PWA)
└── docs/       # 아키텍처, API 명세, DB 설계 문서
```

## 기술 스택

| 영역 | 기술 |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot, Gradle, Spring Data JPA, Validation |
| **Database** | H2 (로컬 개발), PostgreSQL (운영) |
| **LLM** | Google Gemini API (`gemini-3.5-flash-lite`) |
| **Frontend** | React, TypeScript, Vite (PWA) |

## 버전 히스토리 (Changelog)

### `v0.9.0` *(2026-12-23)*
- **`카드 관리` API(`/api/cards`) 및 UI 신설**: 신용카드(`CREDIT`)·체크카드(`CHECK`) 등록·수정·삭제 지원
- **결제수단 단일 소스 자동 연동**: 수동 추가·삭제를 없애고 `현금` + 등록된 자산(`예금`, `페이 계좌`) + 등록된 카드(`신용카드`, `체크카드`)에서 결제수단 목록 자동 구성 *(자산·카드 삭제 시 과거 거래 내역의 결제수단 기록은 그대로 보존)*
- **통계 카드 `일반` / `신용` 2색 지출 비율 바**: 신용카드 지출이 있을 때 일반 지출(`regularExpense`)과 신용 지출(`creditCardExpense`)의 금액·비율을 시각화하고, 불필요한 `총 N건` 배지 제거
- **`자산` 탭 5개 보기 (`총` | `예금` | `적금` | `현금` | `주요`) & 바텀 시트 선택 팝업**: 기본 `현금` 자산 탑재, `주요` 자산은 바텀 시트 팝업으로 선택
- **`자산 관리` 잔액 내부 연필 편집 UI**: 잔액 입력란 안쪽 오른쪽 연필 아이콘(✏️) 클릭 시 활성화 및 `잔액 수정 사유` 입력란 표시
- **`예산` 탭 4기간 확장 (`일별` | `주별` | `월별` | `년별`)** 및 **`더보기 → 통계 설정`** 서브 화면 신설(기본 기간·잔액 표시·예산 현황 표시 설정, 임시저장 메뉴 제거)
- **로컬 개발용 더미데이터 시더(`DataSeeder`)** 추가 (기본 자산 5건, 잔액 수정 이력 2건, 카드 2건, 거래 내역 15건 자동 생성)

### `v0.8.0` *(2026-12-22)*
- **`통계` 탭 고도화**: `주별(WEEKLY)` 기간 조회 API·UI 추가 (`일별 | 주별 | 월별 | 년별`), 히어로 카드 간소화(타이틀·순수지 라벨·보유자산 바 제거) 및 `더보기`에서 순수지 표시 ON/OFF 토글 지원
- **거래 내역 필터링**: 유형(`전체 | 지출 | 수입`)·카테고리 필터 버튼 및 카테고리별 지출 바 터치 연동
- **수입 `입금 자산` 분리**: 지출은 `결제수단`, 수입은 등록된 자산 목록(`입금 자산`)으로 구분 입력·수정
- **`자산` 탭 4개 보기 개편**: 목록 체크박스·설정 아이콘 제거 후 **`총` | `예금` | `적금` | `선택한 자산`** 탭 제공 (`선택한 자산` 전용 선택 패널 + DB 저장)
- **`더보기 → 자산 관리` 이동 & 잔액 잠금 보호**: 자산 수정 시 잔액 입력란 기본 비활성화(`disabled`) → 잠금 해제 아이콘 클릭 시 수정 활성화 및 `잔액 수정 사유` 입력란 표시

### `v0.7.0` *(2026-12-22)*
- **`자산` 화면 3단계 개편**: 조회 화면(체크박스 합산 + ⚙️ 설정 아이콘) / 자산 상세 화면(수입·지출 내역 + 잔액 수정 기록) / 자산 관리 화면(추가·수정·선택 삭제)
- **자산 유형 개편**: `예금(DEPOSIT)`, `적금(SAVINGS)`, `현금(CASH)`, `페이 계좌(PAY)`, `기타(OTHER)`
- **자산 ↔ 결제수단 자동 연동**: 예금 등록 시 `계좌이체 - {계좌명}`, 페이 계좌 등록 시 `페이결제(이체) - {계좌명}` 자동 추가 (자산 삭제 시 기존 결제수단·과거 거래 내역 보존)
- **체크박스 DB 영구 저장 (`included_in_total`)**: 체크된 자산만 합산해 어느 기기에서 접속해도 동일한 총 보유 자산 유지
- **자산별 타임라인 & 잔액 수정 이력 (`GET /api/assets/{id}/timeline`)**: 수동 잔액 조정 시 수정 전/후 금액·차액·사유를 `asset_balance_histories`에 기록

### `v0.6.1` *(2026-12-22)*
- 하단 네비게이션을 **`통계` · `자산` · `+` · `예산` · `더보기`** 5버튼 대칭 구조로 개편
- `자산`과 `예산`을 `더보기` 하위에서 최상위 하단 탭으로 승격 (`AssetsView`, `BudgetView` 컴포넌트 분리)

### `v0.6.0` *(2026-12-22)*
- **자산 관리 기능 및 API 추가 (`/api/assets`)**: 계좌, 현금, 간편결제(카카오페이 등), 예·적금 등 보유 자산 등록·수정·삭제 및 총 보유 자산 집계 (메인 첫 화면 재정 카드에도 연동)
- **`더보기` 메뉴 계층화**: `자산`, `예산`, `결제수단 관리`, `카테고리 관리`, `입력 기록`을 각각 전용 서브 화면으로 분리
- **실수 삭제 방지 관리 UX**: 결제수단·카테고리·자산 관리 화면에 `추가` 버튼과 `삭제`(선택 삭제 모드) 버튼을 분리하고, 결제수단 관리 상단에 **기본 결제수단 선택** 영역 별도 구성
- **예산 전용 화면**: 월 목표 예산 설정 및 이번 달 지출 대비 사용률·잔여 예산 미리보기 제공

### `v0.5.0` *(2026-12-22)*
- 입력 바텀 시트 UX 간소화: 불필요한 헤더·버튼 제거, `입력` 버튼 통합, 분석 결과 표시 시 입력창·예시 자동 숨김
- 확인 카드에서 `대화 입력`(자연어 추가 파싱) / `수동 입력` 2가지 항목 추가 방식 및 지출·수입 합계 동시 표시
- 카테고리·결제수단 커스텀 목록 관리(`더보기`) 및 드롭다운 내 즉시 항목 추가(`CreatableSelect`) 지원 + Gemini 파싱 프롬프트 연동
- `더보기` 탭에 대화 입력 기록(원문·요약·다시 입력) 섹션 추가
- 백엔드 Gemini 일일 호출/토큰 추적(`GeminiUsageTracker`) 및 메인 상단 모델명·오늘 사용 가능량 표시

### `v0.4.0` *(2026-12-22)*
- 모바일 중심 UI 전면 개편: 하단 고정 3버튼 네비게이션 바(`통계` · `+` · `더보기`) 적용
- 일별(`DAILY`) / 월별(`MONTHLY`) / 년별(`YEARLY`) 기간 조회 및 연간 월별 지출 추이 API·차트 구현
- 현재 재정 상태 히어로 카드(순수지·수입·지출 + 월 목표 예산 사용률 바) 추가
- 중앙 `+` 바텀 시트 팝업 입력창 구현 (스와이프/닫기로 내리기 + `localStorage` 자동 임시저장으로 내용 유지)
- `더보기` 설정 화면 추가 (월 목표 예산, 기본 결제수단, 다크 모드, 서버/AI 상태 확인)

### `v0.3.0` *(2026-12-10)*
- React 19 + TypeScript + Vite 기반 모바일 친화적 웹앱(PWA) 프론트엔드 구현
- 대화형 자연어 입력 패널 + 빠른 예시 칩 + AI 분석 결과 확인/수정 카드 UI 구현
- 월별 총 수입/지출/잔액 KPI 카드 및 카테고리별 지출 비율 시각화 추가
- 일별 거래 내역 목록 인라인 수정/삭제 및 백엔드 헬스 상태 표시 연동

### `v0.2.0` *(2026-12-09)*
- Gemini API(`gemini-3.5-flash-lite`) Structured Output 기반 자연어 파싱 API 구현 (`POST /api/ledger/parse`)
- 가계부 거래 내역(`LedgerEntry`) JPA 도메인 및 CRUD API 구현 (`POST/GET/PATCH/DELETE /api/ledger/entries`)
- 월별 수입/지출 합계 및 카테고리별 집계 API 구현 (`GET /api/ledger/summary`)
- 공통 예외 처리(`GlobalExceptionHandler`) 및 MockMvc 통합 테스트 추가

### `v0.1.0` *(2026-12-09)*
- 모노레포 초기 구조 생성 (`backend/`, `frontend/`, `docs/`)
- Java 21 + Spring Boot + Gradle 백엔드 초기 세팅 및 헬스체크 API(`/api/health`) 구현
- 도메인 모델(ERD) 및 핵심 REST API 설계 문서 작성

## API 명세 (현재 구현)

| Method | Path | 설명 |
| :--- | :--- | :--- |
| `GET` | `/api/health` | 서버 상태 및 Gemini 설정 확인 |
| `POST` | `/api/ledger/parse` | 자연어 문장 → 구조화된 거래 항목 후보 파싱 (Gemini API) |
| `POST` | `/api/ledger/entries` | 거래 항목 단건/다건 저장 |
| `GET` | `/api/ledger/entries?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 일별/주별/월별/년별 거래 내역 조회 |
| `PATCH` | `/api/ledger/entries/{id}` | 거래 내역 수정 |
| `DELETE` | `/api/ledger/entries/{id}` | 거래 내역 삭제 |
| `GET` | `/api/ledger/summary?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 기간별 수입/지출(일반·신용 분리), 카테고리 집계, 연간 월별 추이 |
| `GET` | `/api/assets` | 전체 자산 합계 및 보유 자산 목록 조회 |
| `GET` | `/api/assets/{id}/timeline` | 특정 자산의 연동 수입·지출 내역 및 잔액 수정 이력 조회 |
| `POST` | `/api/assets` | 보유 자산 등록 (`예금`, `적금`, `현금`, `페이 계좌`, `기타`) |
| `PATCH` | `/api/assets/{id}` | 보유 자산 잔액/체크 여부/정보 수정 *(잔액 변경 시 수정 이력 자동 저장)* |
| `DELETE` | `/api/assets/{id}` | 보유 자산 삭제 *(과거 거래 내역 보존)* |
| `GET` | `/api/cards` | 등록된 카드 목록 조회 |
| `POST` | `/api/cards` | 신용카드/체크카드 등록 |
| `PATCH` | `/api/cards/{id}` | 카드 정보 수정 |
| `DELETE` | `/api/cards/{id}` | 카드 삭제 *(과거 거래 내역 보존)* |

---

## 실행 방법

### 1. Backend (Spring Boot)
1. 로컬 설정 파일 생성 후 `GEMINI_API_KEY` 입력 (`.gitignore`로 보호됨)
   ```bash
   cp backend/src/main/resources/application-local.yml.example backend/src/main/resources/application-local.yml
   ```
2. 실행
   ```bash
   cd backend
   ./gradlew bootRun      # macOS / Linux
   .\gradlew.bat bootRun  # Windows
   ```
3. 헬스체크: `GET http://localhost:8080/api/health`

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- 접속 주소: `http://localhost:5173` (`/api/*` 요청은 백엔드 `8080` 포트로 자동 프록시)
