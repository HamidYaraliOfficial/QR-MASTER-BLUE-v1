# Build guide / راهنمای ساخت

## English
The Android app is a small Java WebView shell (`android/`) that serves the bundled web app (`src/` → `dist/www`) from `assets/www` through the virtual origin `https://appassets.androidplatform.net/` (secure context, needed for the camera). There is **no Gradle/Android Studio project** in 1.0.0; the APK is produced by `scripts/build-apk.sh`.

1. Requirements: Node 18+, JDK 11+, `aapt`, `dx`, `zipalign`, `apksigner`, an `android.jar` (API 23+).
   Ubuntu/Debian: `sudo apt install openjdk-21-jdk-headless aapt dalvik-exchange zipalign apksigner android-sdk-platform-23`
2. `npm ci`
3. Create **your own** release key once: `bash scripts/make-keystore.sh keystore` (never commit it; back it up — losing it means you can never update the app).
4. `bash scripts/build-apk.sh keystore` → `qr-master-blue-<version>-release.apk` (v1+v2+v3 signed, zipalign'd; the script refuses to build without a release key or with a debug certificate).
5. Tests: `node tests/gen-fixtures.mjs && python3 tests/e2e.py` (needs `pip install playwright && playwright install chromium`).
6. Raise `version` in `package.json` for every store upload (versionCode = major·10000 + minor·100 + patch).
7. AAB: not produced (needs Gradle + bundletool, which could not be downloaded in the build environment). Cafe Bazaar and Myket accept APK.
8. GitHub Actions: `.github/workflows/android.yml` — add secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` (`base64 -w0 qrmasterblue-release.jks`).

## فارسی
اپ اندروید یک پوستهٔ کوچک Java با WebView است (`android/`) که اپ وب بسته‌بندی‌شده را از `assets/www` و از طریق آدرس مجازی `https://appassets.androidplatform.net/` نمایش می‌دهد (زمینهٔ امن HTTPS برای دوربین لازم است). در نسخهٔ ۱٫۰٫۰ پروژهٔ Gradle/Android Studio **وجود ندارد**؛ APK با `scripts/build-apk.sh` ساخته می‌شود.

1. پیش‌نیاز: Node 18+، JDK 11+، ابزارهای `aapt`، `dx`، `zipalign`، `apksigner` و فایل `android.jar` (API 23 به بالا). روی اوبونتو: `sudo apt install openjdk-21-jdk-headless aapt dalvik-exchange zipalign apksigner android-sdk-platform-23`
2. `npm ci`
3. یک‌بار **کلید ریلیز مخصوص خودتان** را بسازید: `bash scripts/make-keystore.sh keystore` (هرگز در گیت نگذارید؛ از آن نسخهٔ پشتیبان بگیرید — با گم‌شدن کلید دیگر نمی‌توانید آپدیت بدهید).
4. `bash scripts/build-apk.sh keystore` ← خروجی `qr-master-blue-<version>-release.apk` با امضای v1+v2+v3. اسکریپت بدون کلید ریلیز یا با گواهی دیباگ ساخت را رد می‌کند.
5. تست: `node tests/gen-fixtures.mjs && python3 tests/e2e.py`
6. برای هر ارسال جدید به بازار `version` را در `package.json` بالا ببرید (versionCode = major·10000 + minor·100 + patch).
7. فایل AAB تولید نشد (به Gradle و bundletool نیاز دارد که در محیط ساخت قابل دانلود نبود). کافه‌بازار و مایکت APK را می‌پذیرند.
8. گیت‌هاب اکشنز: `.github/workflows/android.yml` با چهار Secret بالا.
