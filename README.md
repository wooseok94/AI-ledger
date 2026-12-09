# AI-ledger

부부가 함께 사용하는 **LLM 대화형 가계부** 프로젝트입니다.  
채팅하듯 자연어로 지출/수입을 입력하면 Gemini API가 날짜·카테고리·금액·결제수단을 자동으로 구조화해 부부 공용 가계부에 기록해 줍니다.

- **개발 블로그**: https://wooseok94.github.io/
- **기획 & 아키텍처 글**: [부부가 함께 쓰는 LLM 대화형 가계부 AI-ledger 기획 및 아키텍처 설계](https://wooseok94.github.io/blog/ai-ledger-architecture-plan/)
- **빌드 도구 선택기**: [Java 빌드 도구 선택기: Maven vs Gradle 비교](https://wooseok94.github.io/blog/java-build-tool-gradle-vs-maven/)
- **로컬 실행 & Gradle 가이드**: [docs/local-dev-and-gradle-guide.md](docs/local-dev-and-gradle-guide.md)

---

## 모노레포 구조

```text
AI-ledger/
├── backend/    # Java 21 + Spring Boot (Gradle) REST API 서버
├── frontend/   # React + TypeScript + Vite 모바일 웹앱 (PWA, 예정)
└── docs/       # 기획서, API 명세, DB 설계 문서
```

## 기술 스택

| 영역 | 기술 |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot, Gradle, Spring Data JPA, Validation |
| **Database** | H2 (로컬 개발), PostgreSQL (운영) |
| **LLM** | Google Gemini API (`gemini-3.5-flash-lite`) |
| **Frontend** | React, TypeScript, Vite (PWA) |

## 단계별 로드맵

- [x] **Phase 0**: 프로젝트 기획, 아키텍처 설계, 모노레포 & Spring Boot 초기 세팅
- [ ] **Phase 1 (MVP)**: 자연어 텍스트 입력 → Gemini JSON 파싱 → 확인 카드 저장 → 부부 공용 월별 가계부 (PWA)
- [ ] **Phase 2**: 음성 말하기 입력(STT), 실시간 부부 동기화(SSE), AI 월간 소비 리포트
- [ ] **Phase 3**: 영수증 사진 업로드 자동 입력(멀티모달), 모바일 앱 확장

---

## 로컬 실행 방법 (Backend)

1. 비밀키 설정 파일 복사 (최초 1회)
   ```bash
   cp backend/src/main/resources/application-local.yml.example backend/src/main/resources/application-local.yml
   ```
   생성된 `application-local.yml`에 본인의 `GEMINI_API_KEY`를 입력합니다. *(이 파일은 `.gitignore`로 보호됩니다.)*

2. Spring Boot 실행
   ```bash
   cd backend
   ./gradlew bootRun      # macOS / Linux
   .\gradlew.bat bootRun  # Windows
   ```

3. 헬스체크 확인: `GET http://localhost:8080/api/health`
