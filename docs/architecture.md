# AI-ledger 아키텍처 & 기능 명세 (`v0.6.1`)

## 1. 시스템 개요

**AI-ledger**는 채팅하듯 자연어로 지출·수입을 입력하면 Google Gemini API(`gemini-3.5-flash-lite`)가 거래 내역을 구조화해 저장하고, 보유 자산과 일별·월별·년별 재정 통계를 함께 관리하는 **LLM 대화형 가계부**입니다.

```text
[React + TypeScript PWA (Frontend)]
        │  REST API (/api/*)
        ▼
[Java 21 + Spring Boot (Backend)] ──▶ [Google Gemini API (Structured Output)]
        │  Spring Data JPA
        ▼
[H2 (Local) / PostgreSQL (Prod)]
```

---

## 2. 핵심 사용자 플로우 (`v0.6.1` 구현 기준)

### 2-1. 하단 5버튼 네비게이션 (`통계` · `자산` · `+` · `예산` · `더보기`)
- 모바일 한 손 사용성을 고려한 하단 고정 5버튼 대칭 바: **`통계` · `자산` · `+` · `예산` · `더보기`**
- `통계` 탭 상단에 **현재 재정 상태 히어로 카드**(순수지, **현재 보유 자산 바로가기**, 총 지출, 총 수입, 월 목표 예산 사용률 바) 배치
- 기간 선택 세그먼트(`일별` / `월별` / `년별`)로 즉시 전환하며, `년별` 화면에서는 1~12월 월별 지출 추이 막대 그래프를 제공하고 특정 월 터치 시 해당 월의 `월별` 상세로 이동
- **`자산` 탭**: 은행 계좌, 현금, 간편결제(카카오페이 등), 예·적금 등 현금성 자산 등록·잔액 수정·선택 삭제 및 총 보유 자산·유형별 합계 확인
- **`예산` 탭**: 월 목표 예산 설정 및 이번 달 지출 대비 사용률·잔여 예산 실시간 확인

### 2-2. 대화형 입력 바텀 시트 (`+` 버튼)
1. 중앙 `+` 버튼을 누르면 바텀 시트 팝업이 아래에서 올라오며, 상단 핸들 스와이프·바깥 배경 클릭·`Esc`로 내릴 수 있습니다.
2. 입력 문장과 분석 카드는 `localStorage`에 실시간 임시 저장되어 팝업을 내렸다 다시 열거나 새로고침해도 유지됩니다. *(미저장 초안이 있으면 `+` 버튼에 알림 점 표시)*
3. 자연어 문장을 적고 **`입력`**을 누르면 프론트엔드가 사용자 커스텀 카테고리·결제수단 목록과 함께 `POST /api/ledger/parse`를 호출합니다.
4. Gemini가 추출한 확인/수정 카드가 나타나면 기존 입력창과 예시는 자동으로 숨겨지고, 카테고리·결제수단 드롭다운 안에서 **`+ 추가`**로 새 항목을 즉시 등록할 수 있습니다 (`CreatableSelect`).
5. 하단에서 **`대화 입력`**(자연어 추가 파싱) 또는 **`수동 입력`**(직접 한 줄 추가)을 선택할 수 있으며, **지출 합계**와 **수입 합계**를 함께 확인한 뒤 `POST /api/ledger/entries`로 일괄 저장합니다.

### 2-3. `더보기` 메뉴 및 전용 관리 화면
`더보기` 메인 메뉴에서 각 관리 화면으로 한 단계 더 들어가 안전하게 관리합니다.

- **`결제수단 관리`**: 상단에 **기본 결제수단 선택** 영역을 별도로 분리하고, 하단 목록은 **`추가`** / **`삭제`(선택 삭제 모드)** 버튼으로 실수 삭제 방지
- **`카테고리 관리`**: 지출/수입 탭 분리 + **`추가`** / **`삭제`(선택 삭제 모드)** 버튼으로 안전하게 관리 *(Gemini 파싱 프롬프트에 자동 반영)*
- **`입력 기록`**: 대화형 입력 원문, 저장 시각, 지출/수입 합계, 추출 항목 요약 조회 및 `다시 입력`
- **화면 & 시스템**: 다크 모드, 임시 저장 초안 비우기, 서버 & AI 사용량 상태 *(메인 상단 헤더 배지에도 모델명 + 앱 기준 사용 가능량 표시)*

---

## 3. 데이터 모델

### `ledger_entries` (가계부 거래 내역)
| 컬럼 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `BIGINT (PK)` | 거래 고유 ID |
| `transaction_date` | `DATE` | 거래 날짜 |
| `type` | `VARCHAR(16)` | `EXPENSE` \| `INCOME` |
| `category` | `VARCHAR(50)` | 카테고리 (기본값 및 사용자 커스텀) |
| `item` | `VARCHAR(120)` | 항목명 |
| `amount` | `BIGINT` | 원 단위 양의 정수 금액 |
| `payment_method` | `VARCHAR(40)` | 결제수단 (기본값 및 사용자 커스텀) |
| `memo` | `VARCHAR(300)` | 선택 메모 |
| `raw_input` | `VARCHAR(500)` | 사용자가 입력한 자연어 원문 |
| `created_at` / `updated_at` | `TIMESTAMP WITH TIME ZONE` | 생성/수정 시각 |

### `assets` (보유 현금성 자산)
| 컬럼 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `BIGINT (PK)` | 자산 고유 ID |
| `type` | `VARCHAR(20)` | `BANK` \| `CASH` \| `PAY` \| `SAVINGS` \| `OTHER` |
| `name` | `VARCHAR(80)` | 자산명 (예: `카카오뱅크 입출금`, `지갑 현금`, `카카오페이`) |
| `balance` | `BIGINT` | 현재 잔액 (0원 이상 정수) |
| `memo` | `VARCHAR(200)` | 선택 메모 |
| `created_at` / `updated_at` | `TIMESTAMP WITH TIME ZONE` | 생성/수정 시각 |

### 추후 확장 예정 (공유 가계부 & 인증)
- `households`: 공유 가계부 방 (`id`, `name`, `invite_code`, `created_at`)
- `members`: 구성원 (`id`, `household_id`, `email`, `nickname`, `password_hash`, `created_at`)

---

## 4. REST API 명세 (`v0.6.0`)

| Method | Path | 설명 |
| :--- | :--- | :--- |
| `GET` | `/api/health` | 서버 상태, Gemini 모델명, 일일 사용량/남은 가능량/누적 토큰 조회 |
| `POST` | `/api/ledger/parse` | 자연어 문장 + 커스텀 카테고리/결제수단 컨텍스트 → 거래 항목 후보 JSON 파싱 |
| `POST` | `/api/ledger/entries` | 거래 항목 단건/다건 저장 |
| `GET` | `/api/ledger/entries?period=DAILY\|MONTHLY\|YEARLY` | 일별(`date`), 월별(`year`, `month`), 년별(`year`) 거래 내역 조회 |
| `PATCH` | `/api/ledger/entries/{id}` | 거래 내역 부분 수정 |
| `DELETE` | `/api/ledger/entries/{id}` | 거래 내역 삭제 |
| `GET` | `/api/ledger/summary?period=DAILY\|MONTHLY\|YEARLY` | 기간별 수입/지출 합계, 카테고리별 집계, 연간 월별 추이(`monthlyTrend`) |
| `GET` | `/api/assets` | 총 보유 자산 합계 및 보유 자산 목록 조회 |
| `POST` | `/api/assets` | 보유 자산 등록 |
| `PATCH` | `/api/assets/{id}` | 보유 자산 잔액/정보 수정 |
| `DELETE` | `/api/assets/{id}` | 보유 자산 삭제 |

---

## 5. Gemini API 연동 및 사용량 추적 설계

- **Structured Output 강제**: `responseMimeType: "application/json"` + `responseSchema`를 전달해 스키마에 맞는 JSON만 수신
- **동적 컨텍스트 주입**: 사용자가 관리하는 지출/수입 카테고리 및 결제수단 목록을 시스템 프롬프트에 동적으로 주입
- **인터페이스 분리 (`LedgerParser`)**: 테스트 시 `@MockitoBean`으로 외부 API 호출 없이 통합 테스트 가능
- **앱 기준 일일 사용량 추적 (`GeminiUsageTracker`)**: 한국 시간(`Asia/Seoul`) 자정 기준으로 일일 호출 수와 Gemini 응답의 `usageMetadata.totalTokenCount`를 누적 집계하고, `gemini.daily-limit` 설정값 대비 남은 가능량을 `/api/health`로 제공
