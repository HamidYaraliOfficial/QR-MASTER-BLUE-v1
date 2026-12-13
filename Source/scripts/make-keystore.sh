#!/usr/bin/env bash
# Creates a NEW release keystore for this app only (RSA 4096, 30+ years). Run once; keep the file and password safe.
set -euo pipefail
OUT="${1:-keystore}"; mkdir -p "$OUT"
[ -f "$OUT/qrmasterblue-release.jks" ] && { echo "Keystore already exists in $OUT - refusing to overwrite"; exit 1; }
PASS="$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 24)"
keytool -genkeypair -v -keystore "$OUT/qrmasterblue-release.jks" -storetype JKS -alias qrmasterblue \
  -keyalg RSA -keysize 4096 -validity 12000 -storepass "$PASS" -keypass "$PASS" \
  -dname "CN=Hamid Yarali, OU=QR MASTER BLUE, O=Hamid Yarali & Hamed Yarali, C=IR" >/dev/null 2>&1
cat > "$OUT/keystore.properties" <<EOP
storeFile=qrmasterblue-release.jks
alias=qrmasterblue
storePassword=$PASS
keyPassword=$PASS
EOP
echo "Created $OUT/qrmasterblue-release.jks and keystore.properties (never commit them)."
