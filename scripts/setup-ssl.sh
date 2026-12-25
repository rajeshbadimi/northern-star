#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 2 ]; then
  echo "Usage: sudo bash scripts/setup-ssl.sh <domain> <email>"
  echo "Example: sudo bash scripts/setup-ssl.sh northernstar.in admin@northernstar.in"
  exit 1
fi

DOMAIN="$1"
EMAIL="$2"

echo "=== Enabling Free Let's Encrypt HTTPS for ${DOMAIN} ==="
sudo apt-get update -qq
sudo apt-get install -y -qq certbot python3-certbot-nginx

sudo sed -i "s/server_name .*/server_name ${DOMAIN} www.${DOMAIN};/" /etc/nginx/sites-available/northern-star
sudo nginx -t
sudo systemctl reload nginx

sudo certbot --nginx \
  -d "${DOMAIN}" \
  -d "www.${DOMAIN}" \
  --non-interactive \
  --agree-tos \
  --email "${EMAIL}" \
  --redirect

sudo certbot renew --dry-run
echo "✓ HTTPS is now live at https://${DOMAIN}"
