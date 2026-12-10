# AI-ledger Frontend

React + TypeScript + Vite 기반의 모바일 친화적(PWA) 대화형 가계부 프론트엔드입니다.

## 로컬 실행

```bash
npm install
npm run dev
```

- 개발 서버: `http://localhost:5173`
- `/api/*` 요청은 `vite.config.ts` 프록시를 통해 백엔드(`http://localhost:8080`)로 자동 전달됩니다.
- 배포 환경에서 별도 백엔드 URL을 쓰려면 `VITE_API_BASE_URL` 환경 변수를 지정하세요.
