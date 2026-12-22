# AI-ledger 아키텍처 & 기능 명세 (`v0.9.0`)

## 1. 시스템 개요

**AI-ledger**는 채팅하듯 자연어로 지출·수입을 입력하면 Google Gemini API(`gemini-3.5-flash-lite`)가 거래 내역을 구조화해 저장하고, 보유 자산·카드·예산과 일별·주별·월별·년별 재정 통계를 함께 관리하는 **LLM 대화형 가계부**입니다.

```text
[React + TypeScript PWA (Frontend)]
        │  REST API (/api/*)
        ▼
[Java 21 + Spring Boot (Backend)] ──▶ [Google Gemini API (Structured Output)]
        │  Spring Data JPA
        ▼
[H2 (Local + DataSeeder) / PostgreSQL (Prod)]
```

---

## 2. 핵심 사용자 플로우 (`v0.9.0` 구현 기준)

### 2-1. 하단 5버튼 네비게이션 (`통계` · `자산` · `+` · `예산` · `더보기`)
- **`통계` 탭**:
  - 기간 선택 4개 탭: **`일별` | `주별` | `월별` | `년별`** (앱 시작 기본 기간은 `더보기 → 통계 설정`에서 지정)
  - 간소화된 요약 카드(`총 N건` 배지 제거, 잔액 표시·예산 현황 표시는 `통계 설정`에서 ON/OFF)
  - 신용카드 지출이 발생한 기간에는 **`일반` vs `신용` 2색 지출 비율 바** 표시 (`regularExpense` vs `creditCardExpense`)
  - 카테고리별 지출 막대 터치 또는 거래 내역 `필터` 버튼으로 유형(`전체 | 지출 | 수입`)·카테고리별 즉시 필터링
- **`자산` 탭 (조회 & 상세 전용)**:
  - 상단 5개 보기 탭: **`총` | `예금` | `적금` | `현금` | `주요`** (`현금` 기본 자산 자동 포함)
  - `주요` 탭의 `자산 선택` 버튼 클릭 시 **바텀 시트 팝업**이 열려 체크박스로 주요 자산을 선택·저장(DB `included_in_total` 영구 저장)
  - 자산 터치 시 **상세 화면**으로 이동해 연동된 수입·지출 내역 및 수동 **잔액 수정 기록**(`전체 | 수입·지출 | 잔액 수정`) 조회
- **`예산` 탭**: **`일별` | `주별` | `월별` | `년별`** 각각 목표 예산 설정 및 현재 기간 지출 대비 사용률·남은 예산 실시간 확인

### 2-2. 대화형 입력 바텀 시트 (`+` 버튼) & 결제수단 자동 연동
- **결제수단 단일 소스(Single Source of Truth)**: 수동 추가·삭제 없이 아래 항목에서 자동 구성
  - 기본 **`현금`**
  - 등록된 `신용카드` → **`신용카드 - {카드명}`**
  - 등록된 `체크카드` → **`체크카드 - {카드명}`**
  - 등록된 `예금` 자산 → **`계좌이체 - {계좌명}`**
  - 등록된 `페이 계좌` 자산 → **`페이결제(이체) - {계좌명}`**
- 지출 입력/수정 시 **`결제수단`** 드롭다운(인라인 추가 없음), 수입 입력/수정 시 등록된 자산 목록(**`입금 자산`**, 인라인 추가 없음) 표시. 카테고리는 드롭다운 내 **`+ 카테고리 추가`** 유지.
- 자산이나 카드를 삭제하면 결제수단 목록에서는 자동 제외되지만, 이미 저장된 과거 거래 내역의 `payment_method` 스냅샷은 그대로 보존됩니다.

### 2-3. `더보기` 메뉴 및 전용 관리 화면
- **`자산 관리`**: 자산 추가·수정·선택 삭제(기본 `현금` 삭제 보호). 수정 시 **잔액 입력란은 기본 `disabled`**이며 **입력칸 안쪽 오른쪽 연필 아이콘(✏️)** 클릭 시 활성화 + 아래 **`잔액 수정 사유`** 입력란 표시
- **`카드 관리`**: 신용카드(`CREDIT`)·체크카드(`CHECK`) 등록·수정·선택 삭제
- **`결제수단 관리`**: 자동 연동된 결제수단 목록 확인 및 **기본 결제수단 선택**
- **`카테고리 관리`**: 지출/수입 탭 분리 + `추가` / `삭제`(선택 삭제 모드)
- **`통계 설정`**: 기본 통계 기간(`일/주/월/년`), `수입 - 지출 잔액 표시`, `목표 예산 · 남은 예산 표시` 설정
- **`입력 기록`**: 대화형 입력 원문 이력 조회 및 `다시 입력`
- **화면 & 시스템**: 다크 모드, 서버 & AI 사용량 상태 *(임시 저장 비우기 메뉴는 제거, 바텀 시트 임시저장 기능은 유지)*

---

## 3. 데이터 모델

### `ledger_entries` (가계부 거래 내역)
| 컬럼 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `BIGINT (PK)` | 거래 고유 ID |
| `transaction_date` | `DATE` | 거래 날짜 |
| `type` | `VARCHAR(16)` | `EXPENSE` \| `INCOME` |
| `category` | `VARCHAR(50)` | 카테고리 |
| `item` | `VARCHAR(120)` | 항목명 |
| `amount` | `BIGINT` | 원 단위 양의 정수 금액 |
| `payment_method` | `VARCHAR(40)` | 결제수단/입금자산 문자열 스냅샷 *(자산·카드 삭제 후에도 보존)* |
| `asset_id` | `BIGINT (NULLABLE)` | 연동된 자산 ID *(자산 삭제 시 `NULL` 처리)* |
| `memo` / `raw_input` | `VARCHAR` | 선택 메모 및 자연어 원문 |

### `assets` (보유 현금성 자산) & `asset_balance_histories` (잔액 수정 이력)
- `assets`: `id`, `type(DEPOSIT|SAVINGS|CASH|PAY|OTHER)`, `name`, `balance`, `included_in_total`, `memo`, `created_at`, `updated_at`
- `asset_balance_histories`: `id`, `asset_id`, `previous_balance`, `new_balance`, `diff_amount`, `reason`, `created_at`

### `cards` (등록된 카드)
| 컬럼 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `BIGINT (PK)` | 카드 고유 ID |
| `type` | `VARCHAR(16)` | `CREDIT`(신용카드) \| `CHECK`(체크카드) |
| `name` | `VARCHAR(80)` | 카드명 (예: `현대카드`, `카카오뱅크 체크`) |
| `memo` | `VARCHAR(200)` | 선택 메모 |
| `created_at` / `updated_at` | `TIMESTAMP WITH TIME ZONE` | 생성/수정 시각 |

---

## 4. REST API 명세 (`v0.9.0`)

| Method | Path | 설명 |
| :--- | :--- | :--- |
| `GET` | `/api/health` | 서버 상태, Gemini 모델명, 일일 사용량/남은 가능량/누적 토큰 조회 |
| `POST` | `/api/ledger/parse` | 자연어 문장 + 커스텀 카테고리/결제수단 컨텍스트 → 거래 항목 후보 JSON 파싱 |
| `POST` | `/api/ledger/entries` | 거래 항목 단건/다건 저장 *(연동 결제수단·자산명 매칭 시 `assetId` 자동 연결)* |
| `GET` | `/api/ledger/entries?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 기간별 거래 내역 조회 |
| `PATCH` / `DELETE` | `/api/ledger/entries/{id}` | 거래 내역 수정 / 삭제 |
| `GET` | `/api/ledger/summary?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 기간별 수입·지출(`regularExpense`, `creditCardExpense` 분리), 카테고리 집계, 연간 월별 추이 |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/assets`, `/api/assets/{id}` | 보유 자산 CRUD *(잔액 변경 시 `asset_balance_histories` 자동 저장)* |
| `GET` | `/api/assets/{id}/timeline` | 특정 자산의 연동 수입·지출 내역 및 잔액 수정 이력 조회 |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/cards`, `/api/cards/{id}` | 신용카드·체크카드 CRUD |
