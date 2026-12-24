# AWS EC2 + DuckDNS + Caddy 자동 HTTPS 배포 가이드

**LLM 대화형 가계부 AI-ledger**를 AWS EC2 (`Ubuntu 24.04 LTS`, `t3.micro`)에 Docker Compose + **Caddy 자동 HTTPS**로 배포하는 전체 절차입니다.

---

## 1. 아키텍처

```text
[Browser / Mobile PWA]
   │  https://<내이름>.duckdns.org (443)
   ▼
[Caddy (:80, :443)]  ◀── Let's Encrypt SSL 자동 발급 & 자동 갱신
   │  (Docker 내부 네트워크)
   ▼
[Nginx Frontend] ──(/api/*)──▶ [Spring Boot Backend (-Xmx384m)] ──▶ [PostgreSQL 17]
```

- 외부에 열리는 앱 포트는 **`80` / `443`**뿐입니다. (`5432` PostgreSQL, `8080` 백엔드, `3000` 프론트엔드 포트는 외부 완전 차단)
- Caddy가 Let's Encrypt TLS 인증서를 최초 기동 시 자동 발급하고 만료 전 자동 갱신합니다.

---

## 2. AWS & DuckDNS 사전 준비

1. **DuckDNS** (https://www.duckdns.org): 로그인 후 원하는 서브도메인 생성 (예: `myledger.duckdns.org`)
2. **AWS EC2 생성** (`ap-northeast-2` 서울 리전):
   - OS: `Ubuntu Server 24.04 LTS (HVM)`
   - 인스턴스 유형: `t3.micro` (1GB RAM) 이상
   - 스토리지: `20 GiB` (`gp3`)
   - 보안 그룹 인바운드 규칙:
     - `SSH (22)` → **내 IP**
     - `HTTP (80)` → `0.0.0.0/0`
     - `HTTPS (443)` → `0.0.0.0/0`
3. **탄력적 IP(Elastic IP)** 할당 → EC2에 연결 → DuckDNS `current ip`에 입력 후 `update ip`

---

## 3. EC2 SSH 접속 & 최초 1회 초기 세팅

Windows PowerShell에서 키 파일(`.pem`)이 있는 폴더로 이동 후 SSH 접속:

```powershell
ssh -i .\ai-ledger-key.pem ubuntu@<탄력적-IP>
```

EC2 안에서 프로젝트 클론 및 자동 세팅 스크립트 실행 (**2GB Swap + Docker + Docker Compose** 설치):

```bash
git clone https://github.com/wooseok94/AI-ledger.git
cd AI-ledger
bash deploy/ec2-setup.sh
newgrp docker
```

---

## 4. `.env` 작성 및 첫 배포

```bash
cp .env.example .env
nano .env
```

아래 필수 항목을 입력하고 저장(`Ctrl+O` → `Enter` → `Ctrl+X`):

```dotenv
POSTGRES_DB=ailedger
POSTGRES_USER=ailedger
POSTGRES_PASSWORD=<강력한_DB_비밀번호>

GEMINI_API_KEY=<발급받은_Gemini_API_키>
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_DAILY_LIMIT=1500

# 48자 랜덤 생성 명령: openssl rand -base64 36 | tr -dc 'A-Za-z0-9' | head -c 48
JWT_SECRET=<48자_이상_랜덤_문자열>

# 최초 관리자 고정 (추천: 본인 이메일로만 관리자 자동 승인)
ADMIN_EMAIL=<본인_이메일@gmail.com>

# DuckDNS 도메인 (https:// 빼고 도메인만 입력!)
APP_DOMAIN=<내이름>.duckdns.org
CORS_ALLOWED_ORIGINS=https://<내이름>.duckdns.org

SEED_DUMMY_DATA=false
```

운영 스택 빌드 및 기동:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

컨테이너 및 HTTPS 인증서 발급 로그 확인:

```bash
docker compose -f docker-compose.prod.yml ps
docker logs -f ai-ledger-caddy
```

`certificate obtained successfully` 로그가 뜨면 브라우저나 스마트폰에서 `https://<내이름>.duckdns.org`로 접속하시면 됩니다!

---

## 5. 이후 코드 업데이트 (재배포)

새 버전이 GitHub에 푸시되었을 때 EC2에서 한 줄이면 됩니다:

```bash
cd ~/AI-ledger
bash deploy/deploy.sh
```

## 6. PostgreSQL 자동 백업 (권장)

14일 보관 gzip 자동 백업 스크립트(`deploy/backup-db.sh`)가 포함되어 있습니다.

```bash
# 1회 수동 테스트
bash ~/AI-ledger/deploy/backup-db.sh

# 매일 새벽 4시 자동 백업 crontab 등록
(crontab -l 2>/dev/null; echo "0 4 * * * /home/ubuntu/AI-ledger/deploy/backup-db.sh >> /home/ubuntu/backups/backup.log 2>&1") | crontab -
```
