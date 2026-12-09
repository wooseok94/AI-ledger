# 로컬 실행 & Gradle 사용 가이드 (Windows 기준)

`AI-ledger` 백엔드(Spring Boot + Gradle)를 내 컴퓨터에서 직접 실행하고, Gradle 명령어를 익히기 위한 가이드입니다.

---

## 1. 사전 준비 확인

터미널(PowerShell 또는 VS Code / IntelliJ 터미널)에서 아래 명령어로 Java가 정상 설치되어 있는지 확인합니다.

```powershell
java -version
```

`openjdk version "21.x.x"`가 보이면 준비 완료입니다.

---

## 2. 프로젝트 폴더로 이동

```powershell
cd C:\Users\wooseok\.gemini\antigravity\scratch\AI-ledger\backend
```

> **팁:** VS Code나 IntelliJ IDEA에서 `C:\Users\wooseok\.gemini\antigravity\scratch\AI-ledger` 폴더를 열어두면, 내장 터미널에서 바로 명령어를 실행할 수 있어 훨씬 편합니다.

---

## 3. API 키 설정 확인 (최초 1회)

`backend/src/main/resources/application-local.yml` 파일에 Gemini API 키가 들어 있어야 합니다.  
*(현재 이 PC에는 이미 생성되어 있으며, `.gitignore`로 보호되어 GitHub에는 올라가지 않습니다.)*

다른 PC에서 클론해 실행할 때는 예시 파일을 복사해서 키를 넣으면 됩니다.

```powershell
Copy-Item .\src\main\resources\application-local.yml.example .\src\main\resources\application-local.yml
```

---

## 4. 내 컴퓨터에서 서버 실행하기

`backend` 폴더 안에서 아래 명령어를 실행합니다.

```powershell
.\gradlew.bat bootRun
```

콘솔에 `Started AiLedgerApplication in ... seconds`가 뜨면 서버가 켜진 것입니다!

### 실행 확인 방법

브라우저 주소창에 아래 주소를 입력하거나, 새 PowerShell 창에서 확인합니다.

- **헬스체크 API**: http://localhost:8080/api/health
  - 정상 응답 예시:
    ```json
    {
      "status": "UP",
      "service": "ai-ledger-backend",
      "geminiModel": "gemini-3.5-flash-lite",
      "geminiConfigured": true,
      "timestamp": "..."
    }
    ```
- **H2 로컬 DB 콘솔**: http://localhost:8080/h2-console
  - JDBC URL: `jdbc:h2:mem:ailedger`
  - User Name: `sa`
  - Password: *(비워둠)*
  - `Connect` 클릭 시 현재 테이블과 데이터를 브라우저에서 직접 조회할 수 있습니다.

### 서버 종료하기

실행 중인 터미널 창에서 **`Ctrl + C`** 를 누르면 서버가 안전하게 종료됩니다.

---

## 5. Gradle 사용법 (자주 쓰는 명령어 모음)

이 프로젝트는 **Gradle Wrapper(`gradlew.bat`)**를 포함하고 있어, 컴퓨터에 Gradle을 별도로 설치하지 않아도 `backend` 폴더 안에서 바로 사용할 수 있습니다.

| 명령어 (Windows PowerShell) | 설명 | 언제 쓰나요? |
| :--- | :--- | :--- |
| `.\gradlew.bat bootRun` | Spring Boot 서버 로컬 실행 | 개발하면서 API 테스트할 때 |
| `.\gradlew.bat test` | 작성된 테스트 코드 전체 실행 | 기능 수정 후 깨진 곳이 없는지 확인할 때 |
| `.\gradlew.bat build` | 컴파일 + 테스트 + 실행 가능한 `.jar` 파일 생성 | 배포용 빌드 파일(`build/libs/*.jar`) 만들 때 |
| `.\gradlew.bat clean` | 기존 빌드 결과물(`build/` 폴더) 전부 삭제 | 빌드가 꼬였거나 깨끗하게 다시 빌드하고 싶을 때 |
| `.\gradlew.bat clean build` | 깨끗하게 비운 뒤 처음부터 다시 빌드 + 테스트 | PR/푸시 전 최종 점검할 때 |
| `.\gradlew.bat dependencies` | 프로젝트에 설치된 라이브러리 목록 확인 | 의존성 충돌이나 버전 확인할 때 |

> **macOS / Linux 환경**에서는 `.\gradlew.bat` 대신 `./gradlew` 를 사용합니다.

---

## 6. `build.gradle` 핵심 구조 읽기

`backend/build.gradle`은 이 프로젝트의 **설계도(버전 + 라이브러리 목록)**입니다.

```groovy
plugins {
    id 'java'
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21) // Java 21 사용
    }
}

dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-webmvc'     // REST API 웹 서버
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'   // DB 연동 (JPA)
    implementation 'org.springframework.boot:spring-boot-starter-validation' // 입력값 검증
    runtimeOnly 'com.h2database:h2'                                          // 로컬 개발용 임시 DB
    runtimeOnly 'org.postgresql:postgresql'                                  // 운영용 PostgreSQL 드라이버
}
```

### 새 라이브러리를 추가하고 싶을 때
1. `dependencies { ... }` 안에 `implementation '그룹:이름:버전'` 한 줄을 추가합니다.
2. `.\gradlew.bat build` 또는 IntelliJ의 **Gradle 새로고침(코끼리 아이콘)**을 누르면 자동으로 다운로드됩니다.

---

## 7. 자주 만나는 문제 & 해결 팁

### Q1. `Port 8080 was already in use` 에러가 날 때
이미 다른 곳에서 8080 포트로 서버가 켜져 있다는 뜻입니다.
- 기존 터미널에서 `Ctrl + C`로 서버를 끄고 다시 실행하세요.
- 또는 실행 시 포트를 임시로 바꿀 수 있습니다:
  ```powershell
  .\gradlew.bat bootRun --args='--server.port=8081'
  ```

### Q2. `.\gradlew.bat` 실행 시 `JAVA_HOME` 관련 오류가 날 때
새로 설치한 JDK 21이 기존에 열려 있던 터미널에 아직 반영되지 않았을 수 있습니다.
- 터미널(또는 VS Code/IntelliJ)을 **완전히 닫았다가 다시 열면** 해결됩니다.

### Q3. PowerShell에서 `npm` 실행 시 스크립트 보안 오류가 날 때
Windows PowerShell 기본 정책 때문에 `npm` 대신 **`npm.cmd`**를 사용하면 바로 동작합니다.

```powershell
npm.cmd -v
npm.cmd run dev
```
