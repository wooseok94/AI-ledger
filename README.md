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
├── backend/              # Java 21 + Spring Boot (Gradle) REST API 서버 + Dockerfile
├── frontend/             # React + TypeScript + Vite PWA + Nginx Dockerfile
├── k8s/                  # Kubernetes 매니페스트 & Kustomize (Namespace, StatefulSet, Deployment, Service)
├── deploy/               # AWS EC2 초기 세팅·재배포 스크립트 및 Caddyfile (자동 HTTPS)
├── docs/                 # 아키텍처, API 명세, DB 설계, AWS EC2 배포 가이드 문서
├── .github/workflows/    # GitHub Actions CI (테스트 + Docker 빌드 + k8s 매니페스트 검증)
├── docker-compose.yml    # 로컬 Docker 통합 오케스트레이션 (PostgreSQL + Backend + Frontend)
├── docker-compose.prod.yml # AWS EC2 운영용 Compose (Caddy 자동 HTTPS + 내부 포트 격리)
└── .env.example          # Docker / Kubernetes / EC2 실행용 환경변수 템플릿
```

## 기술 스택

| 영역 | 기술 |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot, Spring Security, JWT (HS256), Gradle, Spring Data JPA, Validation |
| **Database** | PostgreSQL 17 (Flyway 마이그레이션 · Docker 볼륨 / k8s PVC), H2 (로컬 개발) |
| **LLM** | Google Gemini API (`gemini-3.5-flash-lite`) |
| **Frontend** | React, TypeScript, Vite (PWA · Code Splitting), Vitest, Nginx |
| **Infra / CI** | AWS EC2, Caddy (Auto HTTPS), Docker, Docker Compose, Kubernetes (`k8s/` + Kustomize), GitHub Actions |

## 버전 히스토리 (Changelog)

### `v0.20.0` *(2026-12-24)*
- **프론트엔드 아키텍처 모듈화 & UX 정리 (Phase 3)**:
  - 초대형 `SettingsView.tsx`(2,915줄)를 9개 전용 서브 컴포넌트(`src/components/settings/*`)와 최상위 `SubHeader`로 분리
  - 공용 UI 프리미티브(`BottomSheet`, `ConfirmDialog`, `ErrorBoundary`, `ExpenseSplitHero`) 추출: `window.confirm`/`window.alert` 전면 제거, 중복 225줄 스타일 프리뷰 통합, ESC/스크롤 잠금 통일
  - `React.lazy` + `Suspense` 탭 코드 스플리팅 적용(초기 번들 392kB → 302kB), 미사용 레거시 CSS(`split-mini-preview` 220줄 등) 제거, `100dvh`·380px 소형 모바일 대응·`:focus-visible`·`prefers-reduced-motion` 추가
  - `Vitest` 단위 테스트(`format`, `budget`, `storage` 사용자/가계부 격리) 도입 및 GitHub Actions CI 연동
- **프로덕션 운영 인프라 고도화 (Phase 4)**:
  - **Flyway DB 마이그레이션 도입**(`V1__initial_schema.sql`, `V2__ensure_indexes_and_column_lengths.sql`): `postgres` 운영 프로파일을 `ddl-auto: validate` + `baseline-on-migrate: true`로 전환해 기존 EC2 DB 무중단 업그레이드 및 스키마 이력 관리 보장
  - **`docker-compose.prod.yml` & 자동 백업**: 컨테이너 로그 로테이션(`10m × 3`), `t3.micro` 서비스별 `mem_limit` 및 PostgreSQL 저메모리 튜닝(`shared_buffers=128MB`, `max_connections=50`), 14일 보관 gzip 자동 백업 스크립트(`deploy/backup-db.sh`) 추가
  - **Nginx · Caddy · k8s 보안 강화**: `nginx.conf`에 `/api/auth/`·`/api/ledger/parse` Rate Limiting(`429`), `client_max_body_size 1m`, `index.html` `no-cache`, 보안 헤더 추가; `k8s/` `CORS_ALLOWED_ORIGINS` 및 non-root `securityContext` 반영

### `v0.19.0` *(2026-12-24)*
- **보안 하드닝 (Phase 1)**:
  - **Gemini API 키 헤더 전환(`x-goog-api-key`) & 에러 마스킹**: URL 쿼리 키 노출 경로 원천 차단, `RestClient` 명시적 타임아웃(connect 5s / read 25s) 및 `GEMINI_DAILY_LIMIT` 일일 한도 강제(`429`)
  - **JWT/세션 강화**: `RefreshToken` SHA-256 해시 저장 + 비관적 락 회전 + 매일 만료 토큰 자동 정리, 운영(`postgres`) 프로파일에서 기본/짧은 `JWT_SECRET` 기동 차단(Fail-Fast), `/api/auth/logout` 만료 토큰 해제 허용, `SecurityConfig` 기본 `.denyAll()` 및 H2 콘솔 조건부 개방
  - **권한 경계 보강**: 공유 가계부 이름 변경·초대 코드 재발급에 `BookRole.OWNER` 필수 검증, `/api/ledger/parse`에서 차단 사용자 즉시 차단 + DB 트랜잭션 분리(`NOT_SUPPORTED`), `.gitignore`에 `*.pem`·`*.key` 추가
  - **공개 헬스체크 분리**: `GET /api/health`는 실제 DB 연결(`isValid`) 검사 + 최소 필드만 반환(`503 DOWN` 지원), 상세 DB·AI 사용량은 인증 전용 `GET /api/system/status`로 분리
- **백엔드 데이터 정합성 & 성능 (Phase 2)**:
  - **동시성 안전화**: 매월 1일 예산 자동 이월을 `REQUIRES_NEW` + 유니크 충돌 흡수 구조로 개편, `Asset` 잔액 변동에 `PESSIMISTIC_WRITE` 락 적용 및 초과 지출 삭제 시 잔액 왜곡(0원 클램핑) 제거
  - **쿼리 최적화 & 인덱스**: 핵심 테이블(`ledger_entries`, `assets`, `cards`, `refresh_tokens`, `ledger_book_members`, `asset_balance_histories`) 인덱스 추가, `LedgerBookService` 배치 조회로 N+1 제거, `CardService` 청구 집계를 `cardId` FK 스코프 + DB `SUM`으로 전환(카드명 변경 시에도 과거 결제수단 스냅샷과 청구 집계 모두 보존)
  - **스키마·예외 완비**: `payment_method` 길이 `100` 확장 및 DTO `@Size` 검증 보강, `GlobalExceptionHandler`에 `400`(`TypeMismatch`/`DateTime`)·`409`(`DataIntegrity`)·`429`·`500` 핸들러 완비, 회원 삭제 시 0명 고아 가계부 자동 정리
- **프론트엔드 상태 격리 & 버그 패치**:
  - `localStorage`(`settings`·`composerDraft`·`inputHistory`)를 `userId:bookId` 단위로 격리하고 로그아웃 시 즉시 초기화
  - 중복 API 호출(가계부 생성/참여·회원 승인) 제거, 기간·타임라인 조회 비동기 레이스 가드, 신용카드 청구 금액 변경 시 납부 입력란 자동 동기화, 닫기 가능한 에러 배너 및 `showToast` 타이머 정리

### `v0.18.0` *(2026-12-24)*
- **AWS EC2 운영 배포 패키지 & Caddy 자동 HTTPS (`docker-compose.prod.yml`, `deploy/`)**:
  - `docker-compose.prod.yml`: `Caddy 2` 리버스 프록시를 전면에 배치해 `80`/`443` 포트만 개방하고 `PostgreSQL(5432)`·`Backend(8080)`·`Frontend` 내부 포트는 외부 완전 차단 + `t3.micro`(1GB RAM) 최적화(`JAVA_TOOL_OPTIONS=-Xms128m -Xmx384m`)
  - `deploy/Caddyfile`: DuckDNS 등 도메인(`APP_DOMAIN`) 기준 Let's Encrypt TLS 인증서 자동 발급·자동 갱신 및 보안 헤더(`HSTS`, `X-Content-Type-Options` 등) 적용
  - `deploy/ec2-setup.sh` & `deploy/deploy.sh`: 2GB Swap 메모리 + Docker/Compose 자동 설치 및 1줄 재배포·미사용 이미지 정리 스크립트 (`.gitattributes` LF 고정)
  - `frontend/nginx.conf`: Caddy 뒤에서 `X-Forwarded-Proto: https` 헤더가 백엔드까지 유지되도록 `map` 보강
  - `docs/aws-ec2-deploy.md`: AWS EC2 + 탄력적 IP + DuckDNS + HTTPS 단계별 배포 매뉴얼 추가

### `v0.17.1` *(2026-12-24)*
- **Docker/Nginx 리버스 프록시 `POST /api/auth/*` `403 Invalid CORS request` 수정**:
  - `frontend/nginx.conf`: `proxy_set_header Host $host` → `$http_host`(+ `X-Forwarded-Host`)로 수정해 `:3000` 포트가 제거되어 교차 출처로 오인되던 문제 해결
  - `WebConfig`: Spring Security 연동 `CorsConfigurationSource` 빈 도입 및 `CORS_ALLOWED_ORIGINS` 환경변수 지원 (`http://localhost:*`, `http://127.0.0.1:*` 기본 허용 + `server.forward-headers-strategy: framework`)

### `v0.17.0` *(2026-12-24)*
- **관리자 회원 승인제 (`UserRole`: `ADMIN`/`USER`, `UserStatus`: `PENDING`/`APPROVED`/`REJECTED`)**:
  - `.env`의 `ADMIN_EMAIL` 지정 계정(미지정 시 최초 가입 1번째 계정)만 자동 `ADMIN` 승인, 이후 가입 신청자는 `PENDING` 상태로 저장되어 관리자 승인 전까지 로그인·API 접근 차단
  - 가입 시 공유 가계부 초대 코드를 입력하면 관리자 승인 시점에 해당 공유 가계부로 자동 합류 *(승인 전 멤버 노출 방지)*
  - **중복 이메일 상태별 안내**: 이미 승인 대기 중인 이메일로 재신청 시 `"이미 가입 승인 대기 중인 이메일입니다"` 안내 카드 표시
  - **회원가입 비밀번호 확인(`비밀번호 확인`)** 입력란 및 실시간 불일치 검증 추가
- **관리자 전용 회원 승인 API (`/api/admin/users/*`) 및 `더보기 → 회원 승인 관리` UI**:
  - `ADMIN` 계정에게만 노출되는 `승인 대기 / 승인됨 / 거절됨` 탭 화면과 대기 인원 배지
  - 원클릭 `승인`, `거절/차단`(Refresh Token 즉시 폐기 및 API 즉시 차단), 미승인/거절 계정 영구 `삭제` 지원

### `v0.16.0` *(2026-12-24)*
- **Spring Security + JWT 인증 시스템 (`/api/auth/*`)**:
  - `BCrypt` 비밀번호 해싱, Stateless HS256 Access Token(1시간) + DB 저장 회전식 Refresh Token(30일, 로그아웃 시 즉시 폐기)
  - 프론트엔드 로그인/회원가입 화면(`AuthView`) 및 `401` 만료 시 Refresh Token 자동 재발급 재시도
  - 로컬 개발(H2 + `DataSeeder`) 환경에서만 노출되는 데모 계정(`demo@ailedger.com`) 원클릭 체험 버튼 (`demoAccountAvailable`)
- **공유 가계부(`LedgerBook`) & 8자리 초대 코드 (`/api/books/*`)**:
  - 회원가입 시 기본 가계부 자동 생성 또는 초대 코드로 가족·파트너 공유 가계부 즉시 합류
  - `더보기 → 공유 가계부`에서 초대 코드 복사·재발급, 참여 멤버(`방장`/`멤버`) 확인, 이름 변경, 새 가계부 생성 및 실시간 가계부 전환 지원
- **가계부 단위 데이터 격리(`bookId`) & 작성자 배지**:
  - 거래 내역·자산·카드·예산·카테고리 예산·월 자동 이월 로그 전체를 `book_id` 기준으로 완전 격리
  - `LedgerEntry`에 `createdByUserId`·`createdByName`을 기록하고, 2명 이상 참여 중인 공유 가계부에서 거래 내역에 작성자 배지 표시
- **Docker / Kubernetes `JWT_SECRET` 환경변수 연동**: `.env.example`, `docker-compose.yml`, `k8s/secret.example.yaml`, `k8s/backend.yaml` 반영

### `v0.15.0` *(2026-12-23)*
- **Kubernetes (`k8s/`) 매니페스트 및 Kustomize 배포 구성**:
  - 전용 네임스페이스(`ai-ledger`), `ConfigMap`(`ai-ledger-config`), 시크릿 템플릿(`k8s/secret.example.yaml`, 실제 `secret.yaml`은 `.gitignore` 보호)
  - PostgreSQL 17 `StatefulSet` + `1Gi` 영구 볼륨(`PVC`) + `pg_isready` 프로브
  - Spring Boot `Deployment` (`startup`/`readiness`/`liveness` `/api/health` 프로브, 리소스 requests/limits) + `ClusterIP` 서비스
  - Nginx Frontend `Deployment (replicas: 2)` + `LoadBalancer` 서비스 (`http://localhost:3000`)
- **GitHub Actions CI에 Kubernetes 매니페스트 검증(`kubectl kustomize k8s/`) 추가**

### `v0.14.0` *(2026-12-23)*
- **Docker + PostgreSQL 17 통합 구축 (`docker-compose.yml`)**: Named Volume(`ai_ledger_pgdata`)으로 컨테이너 재시작 후에도 가계부 데이터 영구 보존 + `pg_isready` 헬스체크 기반 순차 기동
- **멀티스테이지 `Dockerfile` & Nginx 리버스 프록시**:
  - `backend/Dockerfile`: Eclipse Temurin 21 JDK 빌드 → 경량 JRE non-root(`spring`) 실행 이미지 + `/api/health` 헬스체크
  - `frontend/Dockerfile` + `nginx.conf`: Node 22 빌드 → Nginx 1.27 SPA 서빙 및 `/api/` → `http://backend:8080/api/` 리버스 프록시 (`http://localhost:3000` 단일 진입점)
- **Spring Boot `postgres` 프로파일 & `DefaultCashAssetInitializer`**: 영구 DB에서 더미 데이터 없이도 기본 `현금` 자산 자동 생성, `/api/health` 및 `더보기 → 서버 상태`에 연결된 DB 엔진(`H2`/`PostgreSQL`) 표시
- **GitHub Actions CI (`.github/workflows/ci.yml`)**: `main` 푸시/PR마다 백엔드 Gradle 테스트, 프론트엔드 빌드, 백엔드·프론트엔드 Docker 이미지 빌드 자동 검증

### `v0.13.0` *(2026-12-23)*
- **예산 관리 기준 단일화 (`더보기 → 예산 설정`: `월별` vs `주별`) & `DELETE /api/budgets/all`**:
  - 월별↔주별 상호 연동 및 분배 로직을 제거해 도메인 단순화
  - `더보기 → 예산 설정`에서 관리 기준 변경 시 기존 예산 데이터 전체 삭제 안내 및 확인 모달 후 DB 초기화
  - `예산` 탭과 `가계부` 탭 예산 진행률이 선택한 기준(`월별` 또는 `주별`)에 맞춰 해당 탭에서만 정확히 표시
- **전역 금액 입력 천 단위 콤마(`,`) 자동 포맷**: 예산·카테고리 예산·카드 납부·자산 잔액·거래 내역 입력/수정 전체 적용
- **주별 예산 달력 만 단위 소수점 첫째 자리 표시**: `42,900원` → `4.3만`, `300,000원` → `30만`(`.0` 생략)
- **`지출 구성 표시 스타일` 1열 풀사이즈 실제 프리뷰 & `납부` 버튼 흰색 가독성 수정**: `.field > span`·`.split-style-card > .split-style-desc` CSS 선택자 교정 및 1열 실제 화면 프리뷰 카드로 개편

### `v0.12.1` *(2026-12-23)*
- **`지출 구성 표시 스타일` 시각적 미니 프리뷰 추가**: `더보기 → 가계부 설정`의 4종 스타일 카드에 실제 레이아웃을 축소 구현한 그래픽 썸네일 적용
- **앱 전용 카드대금 납부 확인 모달**: 브라우저 기본 `window.confirm`을 제거하고 출금 계좌·집계 금액·실제 납부 금액·할인 차액을 요약해 주는 중앙 확인 다이얼로그로 교체
- **하단 플로팅 토스트 팝업 전환**: 상단 배너로 인해 카드 목록이 위아래로 밀리던 현상을 제거하고 하단 네비게이션 바 위 플로팅 필(`position: fixed`) 토스트로 개선
- **`신용카드 결제 예정` 스마트 노출 조건**: 연결된 결제 계좌가 현재 보고 있는 자산 탭 목록에 포함될 때만 노출, **영업일 기준 결제일 이후(`today >= adjustedPaymentDate`)**부터 표시, 납부 완료 다음 날부터 자동 숨김

### `v0.12.0` *(2026-12-23)*
- **팝업 바텀시트 오버레이 버그 수정**: `BudgetView`·`SettingsView`의 `.sheet-backdrop` 오타를 `.sheet-overlay`로 교정하고 닫힘 상태 `visibility: hidden`을 적용해 스크롤 시 팝업이 하단에 노출·겹치던 현상 완전 해결
- **카드 결제 계좌 필수화 & 체크카드/현금·직불 계좌 자동 차감**: 체크카드·신용카드 모두 결제 계좌(`linkedAssetId`) 필수 선택으로 변경, 체크카드·계좌이체·페이·현금 지출 및 수입 등록·수정·삭제 시 연결 계좌 자산 잔액에 즉시 반영 *(신용카드는 즉시 차감 제외)*
- **신용카드 결제일·청구 이용기간 등록 & 영업일 기준 납부 카드 (`GET /api/cards/bills`, `POST /api/cards/{id}/pay`)**:
  - 신용카드별 매월 결제일(1~31일)과 청구 이용기간(예: `전월 1일 ~ 말일`, `전월 15일 ~ 당월 14일` 등 커스텀 입력) 지원
  - 주말·대한민국 공휴일 시 **다음 영업일(평일)**로 실제 결제일 자동 계산(`KoreanBusinessDayUtil`)
  - `자산` 탭 하단에 **신용카드 결제 예정** 카드 추가: 카드사 할인·혜택을 반영해 **실제 납부 금액 수정** 후 **`납부`** 버튼으로 연결 계좌에서 차감 및 중복 납부 방지
- **`가계부` 지출 구성 라벨(`현금·직불` / `신용`) & 4가지 표시 스타일 선택**: `더보기 → 가계부 설정`에서 `지출 내부 통합` / `하단 별도 카드` / `도넛 차트형` / `굵은 비율 바` 4가지 스타일 실시간 전환 지원

### `v0.11.0` *(2026-12-23)*
- **`예산` 탭 개편 (`주별` | `월별`) & 통합 수정 팝업**: `일별`·`년별` 탭 제거, `주별` 달력 각 날짜 칸에 분배된 일별 예산 직접 표시, 목표 예산 카드 간소화(금액 + `수정` 버튼) 및 단일 수정 팝업 안에서 금액·분배·반올림 단위를 한 번에 설정
- **매월 1일 예산 자동 이월 (`BudgetRolloverLog` + `@Scheduled`)**: 수동 `이전달 예산 가져오기` 버튼을 제거하고 매월 1일(및 당월 최초 조회 시) 직전 월의 월 전체 예산과 카테고리별 예산을 1회 자동 복사
- **카테고리별 예산 API(`/api/budgets/categories`) & 월별↔주별 비율 연동**: 현황 하단에 배정 비중 요약 바 및 카테고리별 진행률 바 추가, `% 슬라이더 ↔ 금액` 양방향 설정 팝업 제공, 월별·주별 예산 변경 시 기존 비율에 맞춰 서로 자동 연동
- **`가계부`(구 `통계`) 탭 명칭 변경 & UX 다듬기**:
  - 하단 탭 `통계` → `가계부`, `더보기 → 가계부 설정`으로 명칭 통일
  - 카테고리별 지출에서 안내 문구 제거 및 카테고리 터치 시 아래 거래 내역으로 부드럽게 자동 스크롤
  - `일반` / `신용` 비율 박스에 지출 종속 포인터(`▲` + `└ 지출 구성`)와 **민트(`#34d399`) / 앰버(`#fbbf24`)** 배색 적용
- **자산 최초 등록 이력 자동 기록**: 0원 초과 금액으로 새 자산 등록 시 `잔액 수정` 이력에 `처음 금액 입력` 자동 저장 *(0원 등록 시 미기록)*

### `v0.10.0` *(2026-12-23)*
- **예산 DB 영구 저장 API (`/api/budgets`, `/api/budgets/batch`)**: 일별(`YYYY-MM-DD`)·주별(월요일 기준)·월별(`YYYY-MM`)·년별(`YYYY`) 키 단위로 서버 DB에 저장하여 어느 기기에서도 동일한 예산 유지 및 `통계` 탭 실시간 연동
- **`예산` 탭 달력 UI, 하위 기간 자동 분배 & 이전달 예산 가져오기**:
  - `일별`·`주별` 월간 달력(주별은 월~일 전체 행 하이라이트), `월별` 12개월 선택 그리드, `년별` 연도 선택기 추가
  - 주별/월별 예산 저장 시 하위 기간(`주별 → 일별`, `월별 → 주별·일별`) 자동 분배 바텀시트 팝업 제공 (**`원` / `10원` / `100원` / `1,000원` 반올림 단위 선택** + 실시간 예상 금액 미리보기)
  - `월별` 탭에 **`이전달 예산 가져오기`** 버튼 추가 및 `DataSeeder`에 지난달 포함 샘플 예산 자동 시딩
- **카드 ↔ 연결 계좌(자산) 매핑 (`linkedAssetId`)**: 카드 등록·수정 시 연결된 `예금`/`페이 계좌` 자산 선택 지원 *(연결 자산 삭제 시 카드의 연결 정보만 안전하게 해제)*
- **자산관리·카드관리 등록 바텀시트 팝업 전환** 및 **`결제수단 관리` 화면 통합 개편**: 상단 `자산관리`·`카드관리` 바로가기 + 안내 문구, 하단 단일 목록에서 탭 한 번으로 기본 결제수단 선택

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
| `GET` | `/api/health` | 서버·DB 연결 헬스체크(`200 UP` / `503 DOWN`) 및 로컬 데모 여부 *(공개 · 최소 정보)* |
| `GET` | `/api/system/status` | DB 엔진, Gemini 모델명, 오늘 사용량·남은 가능량·누적 토큰 상세 조회 *(인증 필수)* |
| `POST` | `/api/auth/signup`, `/login`, `/refresh`, `/logout` | 회원가입(초대 코드 선택), 로그인, 토큰 회전 재발급, 로그아웃 |
| `GET` | `/api/auth/me` | 현재 로그인 사용자 프로필(역할·상태 포함) 및 소속 공유 가계부 목록 조회 |
| `GET` / `POST` / `DELETE` | `/api/admin/users`, `/{id}/approve`, `/{id}/reject`, `/{id}` | *(관리자 전용)* 전체 회원 목록 조회, 가입 승인, 거절/차단(세션 즉시 폐기), 계정 삭제 |
| `GET` / `POST` / `PATCH` | `/api/books`, `/api/books/join`, `/api/books/{id}/activate` | 공유 가계부 조회·생성·초대 코드 참여·전환·이름 변경·초대 코드 재발급 |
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

| `GET` | `/api/cards/bills` | 영업일 기준 신용카드 청구 내역 조회 |
| `POST` | `/api/cards/{id}/pay` | 신용카드 대금 납부 처리 (할인·조정 금액 반영) |
| `GET` / `PUT` / `DELETE` | `/api/budgets`, `/api/budgets/batch`, `/api/budgets/all` | 기간별 목표 예산 조회·저장·초기화 |
| `GET` / `PUT` | `/api/budgets/categories`, `/api/budgets/categories/batch` | 카테고리별 예산 조회·일괄 저장 |

---

## 실행 방법

### 방법 A. Docker Compose (PostgreSQL 영구 저장 · 추천)
1. `.env.example`을 복사해 `.env` 파일 생성 후 `GEMINI_API_KEY`와 DB 비밀번호 입력 (`.gitignore`로 보호됨)
   ```bash
   cp .env.example .env
   ```
2. 전체 스택(PostgreSQL + Backend + Frontend) 실행
   ```bash
   docker compose up -d --build
   ```
3. 접속 주소: `http://localhost:3000` *(Nginx가 `/api/*`를 백엔드 컨테이너로 자동 프록시)*
4. 중지: `docker compose down` *(DB 볼륨 `ai_ledger_pgdata`는 유지됨)*

### 방법 B. Kubernetes (Docker Desktop 내장 k8s + Kustomize)
> Docker Compose가 `3000` 포트를 사용 중이라면 먼저 `docker compose down`으로 중지해 주세요.

1. 로컬 이미지 빌드
   ```bash
   docker build -t ai-ledger-backend:local ./backend
   docker build -t ai-ledger-frontend:local ./frontend
   ```
2. 네임스페이스 및 Secret 생성 (기존 `.env` 재사용)
   ```bash
   kubectl apply -f k8s/namespace.yaml
   kubectl create secret generic ai-ledger-secret -n ai-ledger --from-env-file=.env --dry-run=client -o yaml | kubectl apply -f -
   ```
3. Kustomize 일괄 배포 및 확인
   ```bash
   kubectl apply -k k8s/
   kubectl get pods,svc,pvc -n ai-ledger
   ```
4. 접속 주소: `http://localhost:3000` · 삭제: `kubectl delete -k k8s/`

### 방법 C. 로컬 개발 실행 (H2 인메모리 DB + 더미 데이터)

#### 1. Backend (Spring Boot)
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

#### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- 접속 주소: `http://localhost:5173` (`/api/*` 요청은 백엔드 `8080` 포트로 자동 프록시)
