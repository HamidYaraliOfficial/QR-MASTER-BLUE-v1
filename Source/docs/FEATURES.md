# Feature status / وضعیت قابلیت‌ها
✅ = implemented and covered by automated tests (Chromium, 84 checks) · ◐ = implemented, not automatically tested · ⏳ = planned, **not** in 1.0.0

| Area | Status | Notes |
|---|---|---|
| Live camera scan (single, continuous batch, torch, flip, zoom if supported) | ◐ | Camera stream + back/pause tested with a fake camera device; real-phone autofocus/torch not tested |
| Gallery image scan | ✅ | |
| Scan formats: QR, Data Matrix, Aztec, PDF417, EAN-13, EAN-8, UPC-A, Code 39, Code 128, ITF | ✅ | verified on independent fixtures |
| Scan formats: Code 93, Codabar, UPC-E, MSI | ⏳ | **generate-only** — the decoding library could not read them in our tests |
| QR generator: text, URL, phone, e-mail, SMS, Wi-Fi, contact (vCard), geo, event | ✅ | each type is re-decoded and compared |
| QR designer: colors, error correction, size, logo, quality checker with score | ✅ | gradients, dot/corner styles, frames: ⏳ |
| Barcode generator (13 formats) with validation + automatic check digit | ✅ | |
| Security Guard (offline URL heuristics) | ✅ | HTTP, IP host, shorteners, credentials, look-alike/IDN, odd host, risky TLD, local host, long URL, redirect param |
| Smart actions with confirmation (open, call-dialer, SMS, mail, map) | ◐ | confirmation dialog tested; Android intents not run on a device |
| History: search, filter, favorites, dedupe, CSV export | ✅ | |
| Tools: bulk ZIP, check digit, URL analyzer, comparator, quality lab, backup/restore (JSON, unencrypted), duplicate finder | ✅/◐ | |
| Persian/English, RTL/LTR, light/dark/auto, accent colors, text size | ✅ | |
| Collections, tags, notes editing, trash/restore | ⏳ | favorites + filters exist |
| Private QR Vault (PIN/biometric/encryption), encrypted backup | ⏳ | |
| Inventory manager, Print Studio / PDF, QR split & combine, QR Pro / ads | ⏳ | no ads and no purchases in 1.0.0 |
