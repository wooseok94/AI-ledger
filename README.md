# AI-ledger

**LLM 대화형 가계부** 프로젝트입니다.  
채팅하듯 자연어로 지출/수입을 입력하면 Gemini API가 날짜·카테고리·금액·결제수단을 자동으로 구조화해 공유 가계부에 기록해 줍니다.

- **개발 블로그**: https://wooseok94.github.io/
- **기획 & 아키텍처 글**: [LLM 대화형 가계부 AI-ledger 기획 및 아키텍처 설계](https://wooseok94.github.io/blog/ai-ledger-architecture-plan/)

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

### `v0.1.0` *(2026-12-09)*
- 모노레포 초기 구조 생성 (`backend/`, `frontend/`, `docs/`)
- Java 21 + Spring Boot + Gradle 백엔드 초기 세팅 및 헬스체크 API(`/api/health`) 구현
- 도메인 모델(ERD) 및 핵심 REST API 설계 문서 작성

---

## 실행 방법 (Backend)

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
