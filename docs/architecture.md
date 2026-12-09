# AI-ledger 아키텍처 & MVP 설계 초안

## 1. 핵심 사용자 플로우 (Phase 1 MVP)

1. 사용자가 채팅 입력창에 자연어로 지출/수입을 입력합니다.
   - 예: `"오늘 점심 김치찌개 11,000원, 아아 4,500원 현대카드로 결제했어"`
2. 프론트엔드가 `POST /api/ledger/parse`로 문장을 전송합니다.
3. Spring Boot 백엔드가 Gemini API(JSON Structured Output)를 호출해 1개 이상의 거래 항목 후보를 추출합니다.
4. 프론트엔드는 추출된 항목을 **확인/수정 카드**로 보여줍니다.
5. 사용자가 확인 후 저장하면 `POST /api/ledger/entries`로 DB에 저장되고, 부부 공용 가계부 내역 및 월별 통계에 반영됩니다.

---

## 2. 도메인 모델 초안 (ERD)

### `households` (부부 가계부 방)
- `id` (PK)
- `name` (예: "우석 ♥ 아내 가계부")
- `invite_code` (고유 초대 코드)
- `created_at`

### `members` (구성원)
- `id` (PK)
- `household_id` (FK -> `households.id`)
- `email` (Unique)
- `nickname`
- `password_hash`
- `created_at`

### `ledger_entries` (가계부 거래 내역)
- `id` (PK)
- `household_id` (FK -> `households.id`)
- `member_id` (FK -> `members.id`, 작성자)
- `transaction_date` (DATE)
- `type` (`EXPENSE` | `INCOME`)
- `category` (예: `식비`, `카페/간식`, `생활/마트`, `교통`, `주거/통신`, `의료/건강`, `쇼핑`, `기타`)
- `item` (항목명)
- `amount` (BIGINT, 원 단위)
- `payment_method` (예: `카드`, `현금`, `계좌이체`)
- `memo` (선택)
- `raw_input` (사용자가 입력한 원문 — 추후 프롬프트 개선용)
- `created_at`, `updated_at`

---

## 3. REST API 설계 초안 (Phase 1)

| Method | Path | 설명 |
| :--- | :--- | :--- |
| `GET` | `/api/health` | 서버 상태 확인 |
| `POST` | `/api/ledger/parse` | 자연어 문장 → 구조화된 거래 항목 후보 파싱 (Gemini API) |
| `POST` | `/api/ledger/entries` | 확정된 거래 항목 저장 (단건/다건) |
| `GET` | `/api/ledger/entries?year=2026&month=12` | 월별 거래 내역 조회 |
| `PATCH` | `/api/ledger/entries/{id}` | 거래 내역 수정 |
| `DELETE` | `/api/ledger/entries/{id}` | 거래 내역 삭제 |
| `GET` | `/api/ledger/summary?year=2026&month=12` | 월별 총 수입/지출 및 카테고리별 집계 |
