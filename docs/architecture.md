# AI-ledger 아키텍처 & 기능 명세 (`v0.19.0`)

## 1. 시스템 개요

**AI-ledger**는 채팅하듯 자연어로 지출·수입을 입력하면 Google Gemini API(`gemini-3.5-flash-lite`)가 거래 내역을 구조화해 저장하고, 보유 자산·카드·예산과 일별·주별·월별·년별 재정 통계를 함께 관리하는 **LLM 대화형 가계부**입니다.

```text
[Browser / Mobile PWA]
        │  https://<APP_DOMAIN> (EC2 Prod: Caddy :80/:443 자동 HTTPS) / http://localhost:3000 (Local)
        ▼
[Caddy 2 (EC2 Prod)] ──▶ [Nginx 1.27 (frontend container / k8s Deployment × 2)]
                            ├── /      ──▶ React + TypeScript SPA 정적 파일
                            └── /api/* ──▶ [Java 21 + Spring Boot (backend container)] ──▶ [Google Gemini API]
                                                   │  Spring Data JPA (profile: postgres / default h2)
                                                   ▼
                                           [PostgreSQL 17 (Docker Volume / k8s StatefulSet + 1Gi PVC) / H2 Local]
```

---

## 2. 핵심 사용자 플로우 (`v0.17.0` 구현 기준)

### 2-0. 회원 인증, 관리자 승인제 & 공유 가계부 (`v0.16.0` ~ `v0.17.0`)
- **관리자 승인제 (`PENDING` → `APPROVED` / `REJECTED`)**:
  - `ADMIN_EMAIL` 지정 계정(미지정 시 최초 가입 1번째 계정)이 자동으로 `ADMIN` 권한을 획득하며, 이후 일반 가입 신청자는 `PENDING` 상태로 등록
  - 회원가입 화면에 **`비밀번호 확인`** 입력란을 제공하고, 이미 승인 대기 중인 이메일로 중복 신청 시 승인 대기 안내 화면을 표시
  - `ADMIN` 전용 `더보기 → 회원 승인 관리` 화면에서 대기 회원을 `승인`(신청 시 입력한 초대 코드 가계부 자동 합류 또는 기본 가계부 생성), `거절/차단`(Refresh Token 즉시 폐기 + 보호 API 즉시 차단), `삭제` 처리 가능
- **JWT 인증 흐름**:
  - 로그인/회원가입 시 Access Token(1h) + Refresh Token(30d) 발급, 이후 모든 보호 API 요청에 `Authorization: Bearer <accessToken>` 헤더 첨부
  - Access Token 만료(`401`) 시 프론트엔드 API 클라이언트가 Refresh Token으로 자동 회전 재발급 후 실패 요청을 1회 자동 재시도
- **공유 가계부 & 데이터 격리**:
  - 모든 핵심 도메인(`ledger_entries`, `assets`, `cards`, `budgets`, `category_budgets`, `budget_rollover_logs`)이 `book_id` 컬럼으로 가계부별 완전 격리
  - `더보기 → 공유 가계부`에서 8자리 초대 코드 복사·재발급, 멤버(`OWNER` 방장 / `MEMBER` 멤버) 조회, 가계부 생성·전환 가능
  - 2인 이상 공유 가계부에서는 거래 내역 항목에 작성자(`createdByName`) 배지를 자동 표시

### 2-1. 하단 5버튼 네비게이션 (`가계부` · `자산` · `+` · `예산` · `더보기`)
- **`가계부` 탭**:
  - 기간 선택 4개 탭: **`일별` | `주별` | `월별` | `년별`** (앱 시작 기본 기간은 `더보기 → 가계부 설정`에서 지정)
  - 간소화된 요약 카드(`총 N건` 배지 제거, 잔액 표시·예산 현황 표시는 `가계부 설정`에서 ON/OFF, 예산 진행률은 `예산 설정`에서 선택한 `월별` 또는 `주별` 탭에서만 노출)
  - 신용카드 지출이 발생한 기간에는 **`현금·직불`(민트) vs `신용`(앰버)** 지출 구성을 표시하며, `더보기 → 가계부 설정`에서 4가지 스타일(`지출 내부 통합` / `하단 별도 카드` / `도넛 차트형` / `굵은 비율 바`) 중 자유롭게 선택 가능
  - 카테고리별 지출 막대 터치 시 해당 카테고리 필터 적용과 함께 아래 거래 내역으로 부드럽게 자동 스크롤
- **`자산` 탭 (조회 & 상세 전용)**:
  - 상단 5개 보기 탭: **`총` | `예금` | `적금` | `현금` | `주요`** (`현금` 기본 자산 자동 포함)
  - `주요` 탭의 `자산 선택` 버튼 클릭 시 **바텀 시트 팝업**이 열려 체크박스로 주요 자산을 선택·저장(DB `included_in_total` 영구 저장)
  - 자산 터치 시 **상세 화면**으로 이동해 연동된 수입·지출 내역 및 `처음 금액 입력`·카드대금 납부·수동 **잔액 수정 기록**(`전체 | 수입·지출 | 잔액 수정`) 조회
  - 목록 하단에 **`신용카드 결제 예정`** 섹션을 배치해 연결 계좌가 현재 탭에 포함되고 **영업일 기준 실제 결제일이 도래한 카드**만 표시(납부 완료 다음 날부터 자동 숨김), 할인·혜택 반영 금액 수정 및 **앱 전용 납부 확인 모달** 제공
- **`예산` 탭 (`월별` 또는 `주별` 단일 기준 + 달력 + 카테고리별 예산)**:
  - `더보기 → 예산 설정`에서 선택한 기준(`월별` 또는 `주별`)에 맞는 단일 화면 표시 *(월별↔주별 교차 연동 제거)*
  - **`월별` 기준**: 12개월 선택 그리드 + 월 목표 예산 + 매월 1일 자동 이월 + 월별 카테고리별 예산
  - **`주별` 기준**: 월간 달력(주 선택 + 각 날짜 칸에 소수점 첫째 자리 `4.3만` 일별 금액 표시) + 주 목표 예산(`일별 분배(7일)` 및 반올림 단위 지원) + 주별 카테고리별 예산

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
- **`자산 관리`**: **바텀시트 팝업**으로 새 자산 등록, 인라인 수정·선택 삭제(기본 `현금` 삭제 보호). 수정 시 **잔액 입력란은 기본 `disabled`**이며 **입력칸 안쪽 오른쪽 연필 아이콘(✏️)** 클릭 시 활성화 + 아래 **`잔액 수정 사유`** 입력란 표시
- **`카드 관리`**: **바텀시트 팝업**으로 신용카드(`CREDIT`)·체크카드(`CHECK`) 등록·수정·선택 삭제 (**결제 계좌 필수**, 신용카드는 **결제일 + 청구 이용기간** 등록)
- **`결제수단 관리`**: 상단 **`자산관리`**·**`카드관리`** 바로가기 + 자동 연동 안내, 하단 **단일 목록에서 항목 탭으로 기본 결제수단 선택**
- **`카테고리 관리`**: 지출/수입 탭 분리 + `추가` / `삭제`(선택 삭제 모드)
- **`예산 설정`**: 예산 관리 기준(`월별` / `주별`) 선택 *(변경 시 확인 모달과 함께 `DELETE /api/budgets/all`로 기존 예산 데이터 초기화)*
- **`가계부 설정`**: 기본 조회 기간(`일/주/월/년`), `수입 - 지출 잔액 표시`, `목표 예산 · 남은 예산 표시`, **1열 실제 화면 프리뷰가 포함된 `지출 구성 표시 스타일` (4종)** 선택
- **`입력 기록`**: 대화형 입력 원문 이력 조회 및 `다시 입력`
- **화면 & 시스템**: 다크 모드, 서버 & AI 사용량 상태 *(임시 저장 비우기 메뉴는 제거, 바텀 시트 임시저장 기능은 유지)*

---

## 3. 데이터 모델

### `users`, `refresh_tokens`, `ledger_books`, `ledger_book_members` (인증 & 공유 가계부)
- `users`: `id`, `email(UNIQUE)`, `password_hash(BCrypt)`, `name`, `role(ADMIN|USER)`, `status(PENDING|APPROVED|REJECTED)`, `pending_invite_code`, `active_book_id`, `created_at`, `updated_at`
- `refresh_tokens`: `id`, `user_id`, `token(UNIQUE)`, `expires_at`, `revoked`, `created_at`
- `ledger_books`: `id`, `name`, `invite_code(UNIQUE, 8자 영숫자)`, `created_at`, `updated_at`
- `ledger_book_members`: `id`, `book_id`, `user_id`, `role(OWNER|MEMBER)`, `joined_at` (`(book_id, user_id)` 유니크)

### `ledger_entries` (가계부 거래 내역)
| 컬럼 | 타입 | 설명 |
| :--- | :--- | :--- |
| `id` | `BIGINT (PK)` | 거래 고유 ID |
| `book_id` | `BIGINT` | 소속 공유 가계부 ID *(모든 조회/수정/삭제 격리 기준)* |
| `created_by_user_id` / `created_by_name` | `BIGINT` / `VARCHAR(40)` | 작성자 ID 및 표시 이름 스냅샷 *(공유 가계부 배지 표시)* |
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

### `cards` & `credit_card_payments` (등록된 카드 및 대금 납부 이력)
- `cards`: `id`, `type(CREDIT|CHECK)`, `name`, `linked_asset_id`(등록 필수), `payment_day(1~31)`, `billing_start_month_offset`, `billing_start_day`, `billing_end_month_offset`, `billing_end_day`, `memo`, `created_at`, `updated_at`
- `credit_card_payments`: `id`, `card_id`, `billing_month(YYYY-MM)`, `billed_amount`, `paid_amount`, `linked_asset_id`, `payment_date`, `paid_at` (`(card_id, billing_month)` 유니크)

### `budgets`, `category_budgets`, `budget_rollover_logs` (예산 및 월 자동 이월)
- `budgets`: `id`, `period(DAILY|WEEKLY|MONTHLY|YEARLY)`, `period_key`, `amount`, `created_at`, `updated_at` (`(period, period_key)` 유니크)
- `category_budgets`: `id`, `period(WEEKLY|MONTHLY)`, `period_key`, `category`, `amount`, `created_at`, `updated_at` (`(period, period_key, category)` 유니크)
- `budget_rollover_logs`: `target_month(PK, YYYY-MM)`, `source_month(YYYY-MM)`, `executed_at` *(매월 1일 자동 이월 1회 실행 보장)*

---

## 4. REST API 명세 (`v0.17.0`)

| Method | Path | 설명 |
| :--- | :--- | :--- |
| `GET` | `/api/health` | 서버·DB 연결 상태(`200 UP` / `503 DOWN`) 및 데모 계정 여부 *(공개 · 최소 정보)* |
| `GET` | `/api/system/status` | DB 엔진(`H2`/`PostgreSQL`), Gemini 모델명, 일일 사용량·남은 가능량·누적 토큰 *(인증 필수)* |
| `POST` | `/api/auth/signup`, `/login`, `/refresh`, `/logout` | 회원가입(관리자 승인 대기 처리·중복 상태 안내), 로그인, 회전식 Refresh Token 재발급, 로그아웃 |
| `GET` | `/api/auth/me` | 현재 로그인 사용자 정보(역할·상태 포함) 및 소속 가계부 목록 조회 |
| `GET` / `POST` / `DELETE` | `/api/admin/users`, `/{id}/approve`, `/{id}/reject`, `/{id}` | *(관리자 전용)* 회원 목록 조회, 가입 승인(초대 코드 자동 합류), 거절/차단, 계정 삭제 |
| `GET` / `POST` / `PATCH` | `/api/books`, `/api/books/join`, `/api/books/{id}`, `/api/books/{id}/activate`, `/api/books/{id}/regenerate-invite` | 공유 가계부 조회·생성·초대 코드 참여·이름 변경·활성 가계부 전환·초대 코드 재발급 |
| `POST` | `/api/ledger/parse` | 자연어 문장 + 커스텀 카테고리/결제수단 컨텍스트 → 거래 항목 후보 JSON 파싱 |
| `POST` | `/api/ledger/entries` | 거래 항목 단건/다건 저장 *(체크카드·계좌·페이·현금·수입 자동 잔액 반영, 신용카드는 제외)* |
| `GET` | `/api/ledger/entries?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 기간별 거래 내역 조회 |
| `PATCH` / `DELETE` | `/api/ledger/entries/{id}` | 거래 내역 수정 / 삭제 *(연동 자산 잔액 자동 원복·재반영)* |
| `GET` | `/api/ledger/summary?period=DAILY\|WEEKLY\|MONTHLY\|YEARLY` | 기간별 수입·지출(`regularExpense`, `creditCardExpense` 분리), 카테고리 집계, 연간 월별 추이 |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/assets`, `/api/assets/{id}` | 보유 자산 CRUD *(초기 0원 초과 등록 시 `처음 금액 입력`, 잔액 변경 시 `asset_balance_histories` 자동 저장)* |
| `GET` | `/api/assets/{id}/timeline` | 특정 자산의 연동 수입·지출 내역 및 초기/카드납부/수동 잔액 수정 이력 조회 |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/cards`, `/api/cards/{id}` | 신용카드·체크카드 CRUD *(결제 계좌 필수, 신용카드 결제일·청구 이용기간 포함)* |
| `GET` / `POST` | `/api/cards/bills`, `/api/cards/{id}/pay` | 영업일 기준 신용카드 청구 내역 조회 및 할인·조정 반영 대금 납부 처리 |
| `GET` / `PUT` / `DELETE` | `/api/budgets`, `/api/budgets/batch`, `/api/budgets/all` | 기간별 목표 예산 조회(당월 1회 자동 이월), 업서트/해제, 일괄 업서트, 기준 변경 시 전체 초기화 |
| `GET` / `PUT` | `/api/budgets/categories`, `/api/budgets/categories/batch` | 월별·주별 카테고리별 예산 조회 및 일괄 업서트/해제 |
