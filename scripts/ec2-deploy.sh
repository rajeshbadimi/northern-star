#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo "  ★ Northern Star Men's Wear — AWS EC2 Deployer"
echo "=================================================="

# 1. Install Docker & Docker Compose plugin on Ubuntu if missing
if ! command -v docker >/dev/null 2>&1; then
  echo "[1/4] Installing Docker Engine..."
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER" || true
fi

# 2. Generate production .env if missing
if [ ! -f .env ]; then
  echo "[2/4] Creating .env with secure random secrets..."
  cp .env.example .env
  RAND_PG=$(openssl rand -hex 16)
  RAND_JWT=$(openssl rand -hex 32)
  sed -i "s/change-me-strong-postgres-password/${RAND_PG}/" .env
  sed -i "s/change-me-64-char-random-jwt-secret/${RAND_JWT}/" .env
fi

mkdir -p infra/certbot/www infra/certbot/conf

# 3. Build and start full stack (Nginx + Next.js Web + API + Postgres + Redis)
echo "[3/4] Building & starting Northern Star containers..."
sudo docker compose -f docker-compose.prod.yml up -d --build

# 4. Smoke test health endpoint
echo "[4/4] Verifying services..."
sleep 6
curl -fsS http://127.0.0.1/api/health && echo ""
echo "=================================================="
echo "  ✓ Northern Star is LIVE on port 80!"
echo "  Storefront: http://$(curl -s ifconfig.me || echo '<EC2-PUBLIC-IP>')"
echo "  Admin:      http://$(curl -s ifconfig.me || echo '<EC2-PUBLIC-IP>')/admin"
echo "=================================================="
