#!/usr/bin/env bash
# Let's Encrypt sertifikatini olish (bir marta, deploy.sh dan keyin):
#     bash deploy/https.sh
# Keyin certbot o'zi avtomatik yangilab turadi.
set -euo pipefail
HOST="${HOST:-ubuntu@3.104.118.217}"
KEY="${KEY:-$HOME/Downloads/Telegram Desktop/baxrom_aws.pem}"
DOMAIN="${DOMAIN:-5tashabbus.boos.uz}"
ssh -i "$KEY" -o IdentitiesOnly=yes "$HOST" "sudo env DOMAIN=$DOMAIN bash -s" <<'REMOTE'
set -euo pipefail
command -v certbot >/dev/null || { apt-get update -qq && apt-get install -y -qq certbot; }
install -d -m 755 /var/www/letsencrypt
certbot certonly --webroot -w /var/www/letsencrypt -d "$DOMAIN" \
  --non-interactive --agree-tos --register-unsafely-without-email --keep-until-expiring
# Yangilangandan keyin Nginx qayta yuklansin
install -d /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\nsystemctl reload nginx\n' > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
chmod 755 /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
install -m 644 /var/www/5tashabbus/deploy/nginx-5tashabbus-ssl.conf /etc/nginx/sites-available/5tashabbus-boos-ssl
ln -sf /etc/nginx/sites-available/5tashabbus-boos-ssl /etc/nginx/sites-enabled/5tashabbus-boos-ssl
nginx -t
systemctl reload nginx
echo "HTTPS yoqildi: https://$DOMAIN/"
REMOTE
