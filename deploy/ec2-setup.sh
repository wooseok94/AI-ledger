#!/usr/bin/env bash
set -euo pipefail

echo "=== [1/3] 2GB Swap 메모리 설정 (t3.micro 1GB RAM 안정화) ==="
if ! swapon --show | grep -q '/swapfile'; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  fi
  sudo sysctl vm.swappiness=10
  if ! grep -q 'vm.swappiness' /etc/sysctl.conf; then
    echo 'vm.swappiness=10' | sudo tee -a /etc/sysctl.conf >/dev/null
  fi
  echo "2GB Swap 설정 완료."
else
  echo "이미 Swap이 설정되어 있습니다."
fi

echo "=== [2/3] Docker Engine & Compose Plugin 설치 (Ubuntu) ==="
if ! command -v docker >/dev/null 2>&1; then
  sudo apt-get update
  sudo apt-get install -y ca-certificates curl gnupg git
  sudo install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  sudo chmod a+r /etc/apt/keyrings/docker.gpg
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
    $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
    sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo apt-get update
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  echo "Docker 설치 완료."
else
  echo "Docker가 이미 설치되어 있습니다."
fi

echo "=== [3/3] 현재 사용자($USER)를 docker 그룹에 추가 ==="
sudo usermod -aG docker "$USER"
sudo systemctl enable --now docker

echo ""
echo "=================================================================="
echo "EC2 초기 세팅이 완료되었습니다!"
echo "docker 그룹 권한을 적용하려면 아래 명령을 실행하거나 SSH를 재접속하세요:"
echo "  newgrp docker"
echo "=================================================================="
