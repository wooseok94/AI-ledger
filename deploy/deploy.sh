#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "[오류] .env 파일이 없습니다. 먼저 'cp .env.example .env' 후 값을 입력해 주세요."
  exit 1
fi

echo "=== [1/4] 최신 코드 가져오기 (git pull) ==="
git pull --ff-only origin main

echo "=== [2/4] 운영 컨테이너 빌드 및 기동 (Caddy 자동 HTTPS 포함) ==="
docker compose -f docker-compose.prod.yml up -d --build

echo "=== [3/4] 사용하지 않는 구 Docker 이미지 정리 (디스크 절약) ==="
docker image prune -f

echo "=== [4/4] 컨테이너 상태 확인 ==="
docker compose -f docker-compose.prod.yml ps
