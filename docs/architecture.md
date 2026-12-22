# AI-ledger 아키텍처 & 기능 명세 (`v0.8.0`)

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

## 2. 핵심 사용자 플로우 (`v0.8.0` 구현 기준)

### 2-1. 하단 5버튼 네비게이션 (`통계` · `자산` · `+` · `예산` · `더보기`)
- 모바일 한 손 사용성을 고려한 하단 고정 5버튼 대칭 바: **`통계` · `자산` · `+` · `예산` · `더보기`**
- **`통계` 탭**:
  - 기간 선택 4개 탭: **`일별` | `주별` | `월별` | `년별`** (`주별`은 월~일 1주 단위)
  - 간소화된 요약 카드(불필요한 타이틀·라벨·보유자산 바 제거, `더보기`에서 순수지 큰 숫자 표시 ON/OFF 전환 가능) + 월 목표 예산 사용률 바
  - 카테고리별 지출 막대 터치 또는 거래 내역 `필터` 버튼으로 유형(`전체 | 지출 | 수입`)·카테고리별 즉시 필터링
- **`자산` 탭 (조회 & 상세 전용)**:
  - 상단 4개 보기 탭: **`총` | `예금` | `적금` | `선택한 자산`** (`선택한 자산` 탭의 `자산 선택` 버튼으로 체크박스 구성 → DB `included_in_total` 영구 저장)
  - 자산 터치 시 **상세 화면**으로 이동해 연동된 수입·지출 내역 및 수동 **잔액 수정 기록**(`전체 | 수입·지출 | 잔액 수정`) 조회
- **`예산` 탭**: 월 목표 예산 설정 및 이번 달 지출 대비 사용률·잔여 예산 실시간 확인

### 2-2. 대화형 입력 바텀 시트 (`+` 버튼)
1. 중앙 `+` 버튼을 누르면 바텀 시트 팝업이 아래에서 올라오며, 상단 핸들 스와이프·바깥 배경 클릭·`Esc`로 내릴 수 있습니다.
2. 입력 문장과 분석 카드는 `localStorage`에 실시간 임시 저장되어 팝업을 내렸다 다시 열거나 새로고침해도 유지됩니다. *(미저장 초안이 있으면 `+` 버튼에 알림 점 표시)*
3. 자연어 문장을 적고 **`입력`**을 누르면 사용자 커스텀 카테고리·결제수단 목록과 함께 `POST /api/ledger/parse`를 호출합니다.
4. 분석 결과 카드가 표시되면 기존 입력창과 예시는 숨겨지고, `지출`은 **`결제수단`**, `수입`은 등록된 자산 목록(**`입금 자산`**)을 선택할 수 있으며 드롭다운 안에서 **`+ 추가`**로 새 항목을 즉시 등록할 수 있습니다 (`CreatableSelect`).
5. 하단에서 **`대화 입력`** 또는 **`수동 입력`**으로 항목을 추가할 수 있으며, **지출 합계**와 **수입 합계**를 확인한 뒤 일괄 저장합니다.

### 2-3. `더보기` 메뉴 및 전용 관리 화면
- **`자산 관리`**: 자산 추가·수정·선택 삭제. 수정 시 **잔액 입력란은 기본 비활성화(`disabled`)**되며 옆 잠금 해제 아이콘 클릭 시 수정 가능 상태 + **`잔액 수정 사유`** 입력란이 열림. **`예금`** 등록 시 `계좌이체 - {계좌명}`, **`페이 계좌`** 등록 시 `페이결제(이체) - {계좌명}` 자동 추가(자산 삭제 시 과거 기록·결제수단 보존)
- **`결제수단 관리`**: 상단에 **기본 결제수단 선택** 영역 분리 + 하단 `추가` / `삭제`(선택 삭제 모드)
- **`카테고리 관리`**: 지출/수입 탭 분리 + `추가` / `삭제`(선택 삭제 모드) *(Gemini 파싱 프롬프트에 자동 반영)*
- **`입력 기록`**: 대화형 입력 원문, 저장 시각, 지출/수입 합계, 추출 항목 요약 조회 및 `다시 입력`
- **화면 & 시스템**: **통계 화면 순수지 표시 토글**, 다크 모드, 임시 저장 초안 비우기, 서버 & AI 사용량 상태 *(메인 상단 헤더 배지에도 모델명 + 앱 기준 사용 가능량 표시)*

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
| `payment_method` | `VARCHAR(40)` | 결제수단 문자열 스냅샷 |
| `asset_id` | `BIGINT (NULLABLE)` | 연동된 자산 ID *(자산 삭제 시 `NULL` 처리, 거래 내역 보존)* |
| `memo` | `VARCHAR(300)` | 선택 메모 |
| `raw_input` | `VARCHAR(500)` | 사용자가 입력한 자연어 원문 |
| `created_at` / `updated_at` | `TIMESTAMP WITH TIME ZONE` | 생성/수정 시각 |

### `assets` (보유 현금성 자산)
| 컬럼 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `BIGINT (PK)` | 자산 고유 ID |
| `type` | `VARCHAR(20)` | `DEPOSIT`(예금) \| `SAVINGS`(적금) \| `CASH`(현금) \| `PAY`(페이 계좌) \| `OTHER`(기타) |
| `name` | `VARCHAR(80)` | 자산명 (예: `카카오뱅크`, `카카오페이`, `지갑 현금`) |
| `balance` | `BIGINT` | 현재 잔액 (0원 이상 정수) |
| `included_in_total` | `BOOLEAN` | 총 보유 자산 합산 포함 여부 (기본 `true`) |
| `memo` | `VARCHAR(200)` | 선택 메모 |
| `created_at` / `updated_at` | `TIMESTAMP WITH TIME ZONE` | 생성/수정 시각 |

### `asset_balance_histories` (자산 잔액 수정 이력)
| 컬럼 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `BIGINT (PK)` | 이력 고유 ID |
| `asset_id` | `BIGINT` | 대상 자산 ID |
| `previous_balance` | `BIGINT` | 수정 전 잔액 |
| `new_balance` | `BIGINT` | 수정 후 잔액 |
| `diff_amount` | `BIGINT` | 차액 (`new_balance - previous_balance`) |
| `reason` | `VARCHAR(200)` | 수정 사유 메모 (선택) |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 수정 시각 |

### 추후 확장 예정 (공유 가계부 & 인증)
- `households`: 공유 가계부 방 (`id`, `name`, `invite_code`, `created_at`)
- `members`: 구성원 (`id`, `household_id`, `email`, `nickname`, `password_hash`, `created_at`)

---

## 4. REST API 명세 (`v0.8.0`)

| Method | Path | 설명 |
| :--- | :--- | :--- |
| `GET` | `/api/health` | 서버 상태, Gemini 모델명, 일일 사용량/남은 가능량/누적 토큰 조회 |
| `POST` | `/api/ledger/parse` | 자연어 문장 + 커스텀 카테고리/결제수단 컨텍스트 → 거래 항목 후보 JSON 파싱 |
| `POST` | `/api/ledger/entries` | 거래 항목 단건/다건 저장 *(연동 결제수단·자산명 매칭 시 `assetId` 자동 연결)* |
| `GET` | `/api/ledger/entries?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 일별(`date`), 주별(`date`), 월별(`year`, `month`), 년별(`year`) 거래 내역 조회 |
| `PATCH` | `/api/ledger/entries/{id}` | 거래 내역 부분 수정 |
| `DELETE` | `/api/ledger/entries/{id}` | 거래 내역 삭제 |
| `GET` | `/api/ledger/summary?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 기간별 수입/지출 합계, 카테고리별 집계, 연간 월별 추이(`monthlyTrend`) |
| `GET` | `/api/assets` | 전체 자산 합계(`allTotalBalance`), 선택한 자산 합계(`totalBalance`) 및 자산 목록 조회 |
| `GET` | `/api/assets/{id}/timeline` | 특정 자산의 연동 수입·지출 내역 및 잔액 수정 이력 조회 |
| `POST` | `/api/assets` | 보유 자산 등록 |
| `PATCH` | `/api/assets/{id}` | 보유 자산 잔액/체크 여부/정보 수정 *(잔액 변경 시 수정 이력 자동 저장)* |
| `DELETE` | `/api/assets/{id}` | 보유 자산 삭제 *(과거 거래 내역 보존)* |
