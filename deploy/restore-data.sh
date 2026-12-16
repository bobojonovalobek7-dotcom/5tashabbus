#!/usr/bin/env bash
# Sayt ma'lumotlarini (baza + yuklangan rasm va PDF'lar) backup/ papkasidan serverga tiklaydi.
# Saytni serverga qayta chiqarish tartibi (kompyuterdan, Git Bash'da):
#     bash deploy/restore-data.sh     # 1) ma'lumotlarni tiklash
#     bash deploy/deploy.sh           # 2) sayt fayllari, xizmat va Nginx
#     bash deploy/https.sh            # 3) sertifikat yo'q bo'lsa (yangi serverda)
# So'ng admin parolini o'rnating (README ga qarang).
#
# Serverda baza allaqachon bo'lsa, skript to'xtaydi. Ustidan yozish uchun: FORCE=1 bash deploy/restore-data.sh
# (eski baza site.db.before-restore-<sana> nomi bilan saqlab qolinadi).
set -euo pipefail

HOST="${HOST:-ubuntu@3.104.118.217}"
KEY="${KEY:-$HOME/Downloads/Telegram Desktop/baxrom_aws.pem}"
SSH=(ssh -i "$KEY" -o IdentitiesOnly=yes "$HOST")

cd "$(dirname "$0")/.."
[ -f backup/site.db ] || { echo "backup/site.db topilmadi"; exit 1; }

echo "==> Ma'lumotlar yuborilmoqda: $HOST"
tar -czf - -C backup site.db uploads | "${SSH[@]}" "cat > /tmp/urdu5t-data.tgz"

"${SSH[@]}" "sudo env FORCE=${FORCE:-0} bash -s" <<'REMOTE'
set -euo pipefail
id urdu5t >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin urdu5t
install -d -o urdu5t -g urdu5t -m 755 /var/lib/urdu5t /var/lib/urdu5t/uploads
if [ -f /var/lib/urdu5t/site.db ]; then
  if [ "$FORCE" != "1" ]; then
    echo "Serverda baza bor — tegilmadi. Ustidan yozish uchun: FORCE=1 bash deploy/restore-data.sh"
    rm -f /tmp/urdu5t-data.tgz
    exit 1
  fi
  cp -a /var/lib/urdu5t/site.db "/var/lib/urdu5t/site.db.before-restore-$(date +%Y%m%d-%H%M)"
fi
systemctl stop urdu5t-api 2>/dev/null || true
rm -rf /tmp/urdu5t-data && mkdir -p /tmp/urdu5t-data
tar -xzf /tmp/urdu5t-data.tgz -C /tmp/urdu5t-data
install -o urdu5t -g urdu5t -m 644 /tmp/urdu5t-data/site.db /var/lib/urdu5t/site.db
cp -n /tmp/urdu5t-data/uploads/* /var/lib/urdu5t/uploads/ 2>/dev/null || true
chown -R urdu5t:urdu5t /var/lib/urdu5t/uploads
rm -rf /tmp/urdu5t-data /tmp/urdu5t-data.tgz
systemctl start urdu5t-api 2>/dev/null || true
echo "Tiklandi: $(ls /var/lib/urdu5t/uploads | wc -l) ta fayl va baza"
REMOTE
