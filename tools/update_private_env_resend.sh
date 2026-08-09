#!/bin/sh
set -eu

ENV_FILE="${1:-/volume1/Important_Private_Tokens/.env}"
RESEND_KEY="${RESEND_API_KEY:-}"

if [ "$RESEND_KEY" = "" ]; then
  echo "Set RESEND_API_KEY before running this script." >&2
  echo "Example: RESEND_API_KEY=re_xxxxx $0 $ENV_FILE" >&2
  exit 1
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "Env file not found: $ENV_FILE" >&2
  exit 1
fi

BACKUP_FILE="${ENV_FILE}.bak.$(date +%Y%m%d%H%M%S)"
TMP_FILE="$(mktemp)"
cp "$ENV_FILE" "$BACKUP_FILE"

awk -v resend_key="$RESEND_KEY" '
BEGIN {
  values["EMAIL_PROVIDER"]="resend"
  values["RESEND_API_KEY"]=resend_key
  values["RESEND_API_URL"]="https://api.resend.com/emails"
  values["EMAIL_FROM_EMAIL"]="onboarding@supriyadigitals.store"
  values["EMAIL_FROM_NAME"]="Supriya Digitals"
  values["EMAIL_REPLY_TO"]="onboarding@supriyadigitals.store"
  delete_keys["SMTP_HOST"]=1
  delete_keys["SMTP_PORT"]=1
  delete_keys["SMTP_USERNAME"]=1
  delete_keys["SMTP_PASSWORD"]=1
  delete_keys["SMTP_FROM_EMAIL"]=1
  delete_keys["SMTP_FROM_NAME"]=1
}
{
  line=$0
  if (line ~ /^[A-Za-z0-9_]+=/) {
    key=line
    sub(/=.*/, "", key)
    if (key in delete_keys) {
      next
    }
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

echo "Updated $ENV_FILE for Resend"
echo "Backup saved to $BACKUP_FILE"
