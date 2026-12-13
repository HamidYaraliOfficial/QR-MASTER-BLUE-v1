#!/usr/bin/env bash
# Offline-friendly APK build (no Gradle / no Google Maven): aapt + javac + dx + zipalign + apksigner
# Needs: JDK 11+, Node 18+, Android build-tools (aapt, dx, zipalign, apksigner) and an android.jar (API 23+).
#   Ubuntu/Debian:  sudo apt install aapt dalvik-exchange zipalign apksigner android-sdk-platform-23
# Usage: scripts/build-apk.sh <keystore-dir>      (dir contains keystore.properties + .jks)
set -euo pipefail
cd "$(dirname "$0")/.."
KS_DIR="${1:?usage: build-apk.sh <keystore-dir>}"
BT="${BUILD_TOOLS:-/usr/lib/android-sdk/build-tools/debian}"
AJ="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
PKG=com.hamidyarali.qrmasterblue
VER=$(node -p "require('./package.json').version"); IFS=. read -r MA MI PA <<<"$VER"; VC=$((MA*10000+MI*100+PA))
prop(){ grep "^$1=" "$KS_DIR/keystore.properties" | cut -d= -f2-; }
JKS="$KS_DIR/$(prop storeFile)"; ALIAS=$(prop alias); SP=$(prop storePassword); KP=$(prop keyPassword)
[ -f "$JKS" ] || { echo "release keystore missing - refusing to build (no debug-key fallback)"; exit 1; }
keytool -list -v -keystore "$JKS" -storepass "$SP" 2>/dev/null | grep -qi "Android Debug" && { echo "debug key refused"; exit 1; }
node scripts/build-web.mjs
B=build; rm -rf $B; mkdir -p $B/assets $B/gen $B/classes
cp -r dist/www $B/assets/www
"$BT/aapt" package -f -M android/AndroidManifest.xml -S android/res -A $B/assets -I "$AJ" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$VC" --version-name "$VER" \
  --rename-manifest-package $PKG -m -J $B/gen -F $B/unsigned.apk
javac -nowarn -source 8 -target 8 -bootclasspath "$AJ" -d $B/classes $(find $B/gen android/src -name '*.java') 2>$B/javac.log || { cat $B/javac.log; echo "javac FAILED"; exit 1; }
[ -n "$(find $B/classes -name '*.class')" ] || { echo "no classes compiled"; exit 1; }
"$BT/dx" --dex --output=$B/classes.dex $B/classes
( cd $B && "$BT/aapt" add unsigned.apk classes.dex >/dev/null )
"$BT/zipalign" -f -p 4 $B/unsigned.apk $B/aligned.apk
OUT="qr-master-blue-$VER-release.apk"
"$BT/apksigner" sign --ks "$JKS" --ks-key-alias "$ALIAS" --ks-pass "pass:$SP" --key-pass "pass:$KP" \
  --min-sdk-version 23 --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "$OUT" $B/aligned.apk
"$BT/apksigner" verify --min-sdk-version 23 --verbose --print-certs "$OUT" | tee build/verify.txt | grep -E "Verifies|v1 |v2 |v3 |DN:"
grep -qi "Android Debug" build/verify.txt && { echo "FAILED: debug certificate"; exit 1; }
grep -q "v2 scheme.*true" build/verify.txt || { echo "FAILED: v2 signature missing"; exit 1; }
sha256sum "$OUT" | tee "$OUT.sha256"
