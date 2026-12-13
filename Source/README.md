<div align="center">

<img src="branding/logo-512-store.png" width="128" alt="QR MASTER BLUE logo">

# QR MASTER BLUE · کیوآر مستر بلو

**Scan. Create. Manage. Stay safe. · اسکن کن، بساز، مدیریت کن، ایمن بمان.**

Offline QR & barcode scanner / creator for Android · اسکنر و سازندهٔ آفلاین QR و بارکد برای اندروید

Developers · سازندگان: **Hamid Yarali (حمید یارعلی)** & **Hamed Yarali (حامد یارعلی)**

</div>

> ⚠️ **Status / وضعیت:** v1.0.0 — the web app is covered by 84 automated Chromium tests (`docs/TEST_REPORT.txt`). The APK was built and its signature verified, but it has **not yet been installed on a physical phone or emulator**. · APK ساخته و امضایش بررسی شده، اما هنوز روی گوشی واقعی/شبیه‌ساز نصب و تست نشده است. See `docs/FEATURES.md` for exactly what is implemented. · فهرست دقیق قابلیت‌ها در `docs/FEATURES.md`.

---
## English

### Features
- **Scan** QR, Data Matrix, Aztec, PDF417, EAN-13, EAN-8, UPC-A, Code 39, Code 128, ITF from the camera (continuous batch mode, torch, flip, zoom when supported) or from gallery images.
- **Create** QR codes for text, URL, phone, e-mail, SMS, Wi-Fi, contact (vCard), location and calendar events; design colors, error correction, size and logo; every code is **re-decoded automatically** with a quality score.
- **Barcodes**: 13 formats (EAN-13/8, UPC-A/E, Code 39/93/128, Codabar, ITF, MSI, Data Matrix, PDF417, Aztec) with per-standard validation and automatic check digits.
- **QR Security Guard**: offline link heuristics (HTTP, IP host, shorteners, credentials in URL, look-alike domains, risky TLDs, redirects…). Nothing opens without your confirmation.
- **History** with search, filters, favorites, duplicate prevention, CSV export. **Tools**: bulk generator (ZIP), check-digit calculator, URL analyzer, code comparator, QR quality lab, backup/restore, duplicate finder.
- Persian (RTL) & English (LTR), light/dark/auto theme, blue shades, text size. **No internet permission, no ads, no tracking.**

### Screenshots
| | | |
|---|---|---|
| ![](docs/screenshots/en-01-scan.jpg) | ![](docs/screenshots/en-02-security.jpg) | ![](docs/screenshots/en-03-create.jpg) |
| ![](docs/screenshots/en-04-barcode.jpg) | ![](docs/screenshots/en-05-history.jpg) | ![](docs/screenshots/en-06-tools.jpg) |
| ![](docs/screenshots/en-07-design.jpg) | ![](docs/screenshots/en-08-themes.jpg) | |

*Store graphics are simulated from the real app UI rendered in Chromium, not photos of a physical phone.*

### Requirements & build
Android 7.0+ (API 24). Permissions: `CAMERA`, `VIBRATE`. To build: Node 18+, JDK 11+, aapt/dx/zipalign/apksigner — see [`docs/BUILD_GUIDE.md`](docs/BUILD_GUIDE.md).
```bash
npm ci
bash scripts/make-keystore.sh keystore     # once; keep it secret
bash scripts/build-apk.sh keystore         # signed release APK
python3 tests/e2e.py                       # automated tests
```
### Project structure
```
src/            web app (app.js, core.js, i18n.js, style.css, boot.js, fonts/)
android/        Java WebView shell, manifest, resources, icons
scripts/        build-web, build-apk, make-keystore, make-icons, make-screenshots
tests/          Playwright end-to-end tests + barcode fixtures
docs/           privacy policy, features, build guide, changelog, licenses, store texts
branding/       logo PNGs
```
### Tech
Vanilla JS (ES2018 bundle via esbuild, ES5 boot with polyfills for old WebViews ≥ Chrome 64), bwip-js (generation), zxing-js + jsQR (decoding), fflate (ZIP), Java WebView shell. See [`docs/THIRD_PARTY_LICENSES.md`](docs/THIRD_PARTY_LICENSES.md).

### Privacy · License · Contributing
Everything stays on the device — [`docs/PRIVACY_POLICY.md`](docs/PRIVACY_POLICY.md). MIT License. Issues and pull requests are welcome; please run `python3 tests/e2e.py` before submitting.

---
## فارسی

### قابلیت‌ها
- **اسکن** QR، Data Matrix، Aztec، PDF417، EAN-13، EAN-8، UPC-A، Code 39، Code 128 و ITF با دوربین (اسکن پیوستهٔ گروهی، فلش، چرخش دوربین، زوم در صورت پشتیبانی) یا از تصویر گالری.
- **ساخت QR** برای متن، لینک، تلفن، ایمیل، پیامک، وای‌فای، مخاطب (vCard)، مکان و رویداد؛ شخصی‌سازی رنگ، تصحیح خطا، اندازه و لوگو؛ هر کد **خودکار دوباره خوانده می‌شود** و امتیاز کیفیت می‌گیرد.
- **بارکد**: ۱۳ فرمت با اعتبارسنجی مخصوص هر استاندارد و افزودن خودکار رقم کنترل.
- **نگهبان امنیتی QR**: بررسی اولیهٔ آفلاین لینک (HTTP، IP، لینک کوتاه، اطلاعات ورود، دامنهٔ مشابه، پسوند پرخطر، تغییر مسیر و…). هیچ چیزی بدون تأیید شما باز نمی‌شود.
- **تاریخچه** با جست‌وجو، فیلتر، علاقه‌مندی، جلوگیری از تکرار و خروجی CSV. **ابزارها**: ساخت انبوه (ZIP)، رقم کنترل، تحلیل لینک، مقایسهٔ دو کد، آزمایشگاه کیفیت، پشتیبان‌گیری/بازیابی، یافتن تکراری‌ها.
- فارسی (راست‌به‌چپ) و انگلیسی، تم روشن/تاریک/خودکار، طیف‌های آبی، اندازهٔ متن. **بدون مجوز اینترنت، بدون تبلیغ، بدون ردیابی.**

### تصاویر
| | | |
|---|---|---|
| ![](docs/screenshots/fa-01-scan.jpg) | ![](docs/screenshots/fa-02-security.jpg) | ![](docs/screenshots/fa-03-create.jpg) |
| ![](docs/screenshots/fa-04-barcode.jpg) | ![](docs/screenshots/fa-05-history.jpg) | ![](docs/screenshots/fa-06-tools.jpg) |
| ![](docs/screenshots/fa-07-design.jpg) | ![](docs/screenshots/fa-08-themes.jpg) | |

*تصاویر استوری از رابط واقعی برنامه در Chromium شبیه‌سازی شده‌اند، نه عکس از گوشی فیزیکی.*

### پیش‌نیاز و ساخت
اندروید ۷٫۰ به بالا. مجوزها: دوربین و لرزش. راهنمای کامل: [`docs/BUILD_GUIDE.md`](docs/BUILD_GUIDE.md).

### ساختار پروژه · فناوری‌ها
مطابق بخش انگلیسی بالا. فناوری‌ها: جاوااسکریپت (بسته‌بندی ES2018 با esbuild و boot سازگار با WebView قدیمی)، bwip-js، zxing-js، jsQR، fflate و پوستهٔ Java WebView.

### حریم خصوصی · مجوز · مشارکت
همهٔ داده‌ها فقط روی دستگاه می‌مانند — [`docs/PRIVACY_POLICY.md`](docs/PRIVACY_POLICY.md). مجوز MIT. مشارکت با Issue و Pull Request خوش‌آمد است.

### اطلاعات توسعه‌دهندگان
**Hamid Yarali – حمید یارعلی** · **Hamed Yarali – حامد یارعلی**
