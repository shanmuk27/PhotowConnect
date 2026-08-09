#!/bin/sh
set -eu

ENV_FILE="${1:-/volume1/Important_Private_Tokens/.env}"

if [ ! -f "$ENV_FILE" ]; then
  echo "Env file not found: $ENV_FILE" >&2
  exit 1
fi

BACKUP_FILE="${ENV_FILE}.bak.$(date +%Y%m%d%H%M%S)"
TMP_FILE="$(mktemp)"
cp "$ENV_FILE" "$BACKUP_FILE"

awk '
BEGIN {
  values["SMTP_HOST"]="in-v3.mailjet.com"
  values["SMTP_PORT"]="587"
  values["SMTP_USERNAME"]="51ff2936eb14b80ad5adfef2b295c32a"
  values["SMTP_PASSWORD"]="1e4043c15a5be05e225f9bdb4607e1eb"
  values["SMTP_FROM_EMAIL"]="noreply@takerconnect.dpdns.org"
  values["SMTP_FROM_NAME"]="TakerConnect"
  values["ADMIN_API_KEY"]="Shanmuk@270507#27njncjksdncjk4fd4gvdfsferfemkgdnderikkjekvjkkmlsdfkjvdfkmfd"
}
{
  line=$0
  if (line ~ /^[A-Za-z0-9_]+=/) {
    key=line
    sub(/=.*/, "", key)
    if (key in values) {
      print key "=" values[key]
      seen[key]=1
      next
    }
  }
  print line
}
END {
  for (key in values) {
    if (!(key in seen)) {
      print key "=" values[key]
    }
  }
}
' "$ENV_FILE" > "$TMP_FILE"

cat "$TMP_FILE" > "$ENV_FILE"
rm -f "$TMP_FILE"

echo "Updated $ENV_FILE"
echo "Backup saved to $BACKUP_FILE"
