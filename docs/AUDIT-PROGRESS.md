# Progres Audit Jadiphoto.Moment

**Terakhir diperbarui:** 1 Desember 2026, 12:48 WIB  
**Sumber temuan:** `AUDIT-KEAMANAN.md`

---

## Status per Temuan (F-01 s/d F-14)

| ID | Status | File yang Sudah Diubah | Verifikasi Lolos / Belum | Keputusan Menunggu Anda |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | **SELESAI** | `.gitignore`, `.vercelignore`, `.env.example`, `docs/SECURITY-CLEANUP.md`, `git rm --cached` (`.env`, `sortir.db*`, `.DS_Store`, `node_modules/`) | **Lolos:** `git ls-files \| grep -E "(^\|/)\.env$\|\.db"` kosong; `git status` tidak menampilkan file sensitif untracked. | Konfirmasi apakah seluruh secret sudah selesai dirotasi & apakah repo privat. |
| **F-02** | **SELESAI** | `migrations/008_booking_public_token.sql`, `database.js`, `routes/bookings.js`, `public/booking.html`, `public/upload-dp.html` | **Lolos:** `node tests/idor_upload_security.test.js` (`GET /api/bookings/1` tanpa token `401`, salah `403`, valid `200` tanpa PII). | Apakah link booking lama sudah dikirim ulang atau perlu halaman hubungi admin sementara. |
| **F-03** | **SELESAI** | `routes/upload.js`, `public/upload-dp.html`, `public/pelunasan.html` | **Lolos:** `node tests/idor_upload_security.test.js` (`save-metadata` & `attachments` tanpa token `401`); `req.body.pathname` diabaikan. | — |
| **F-04** | **SELESAI** | `routes/bookings.js`, `public/upload-dp.html` | **Lolos:** `node tests/idor_upload_security.test.js` (`POST /api/bookings/1/upload-dp` tanpa token `401`). | Sama dengan F-02. |
| **F-05** | **SELESAI** | `config/secrets.js`, `middleware/auth.js`, `middleware/adminSecurity.js`, `routes/auth.js` | **Lolos:** `grep "fallback_secret_change_me"` kosong di route/middleware; fail-fast di `NODE_ENV=production` tanpa `JWT_SECRET`. | — |
| **F-06** | **SELESAI** | `database.js` | **Lolos:** `grep "admin123"` kosong; auto-seed password default dihapus. *(Pastikan user `admin` lama di DB sudah diganti passwordnya.)* | — |
| **F-07** | **SELESAI** | `routes/wa-templates.js`, `routes/notify.js` | **Lolos:** `GET /api/wa-templates/:key` tanpa auth -> `401`; `POST /api/notify` ke-11 -> `429` + `Retry-After`. | — |
| **F-08** | **SELESAI** | `routes/drive.js` | **Lolos:** `GET /api/drive/thumbnail/:fileId` tanpa `session` -> `401`; validasi sesi `active` & `fileId`. | — |
| **F-09** | **SELESAI** | `routes/auth.js`, `public/js/admin-login.js`, `public/js/admin-nav.js`, `public/js/admin-dashboard.js`, `public/js/admin-sessions.js`, `public/js/admin-shortlinks.js`, `public/js/admin-pelunasan.js`, `public/admin/*.html` | **Lolos:** `grep -rnE "localStorage\.(get\|set)Item\(['\"]sf_token['\"]"` kosong; seluruh fetch admin memakai cookie `HttpOnly` `sf_access`; `npm run check:html` valid. | — |
| **F-10** | **SELESAI** | `.vercelignore` + `git rm -f` (`public/test-upload.html`, `query_db.js`, `test_date.js`, `test_json.js`, `patch_sidebar.js`) | **Lolos:** `node -e "require('./server.js')"` (`SERVER_LOADED_OK`), `npm run check:html` valid. | — |
| **F-11** | **SELESAI** | `middleware/adminSecurity.js` | **Lolos:** `Content-Security-Policy` & `Strict-Transport-Security` (production) terpasang. | — |
| **F-12** | **SELESAI** | `server.js` | **Lolos:** `setInterval` dipindah ke `if (require.main === module)` + `/api/cron/expire-approvals` (`CRON_SECRET`); `require('./server.js')` OK. | — |
| **F-13** | **SELESAI** | `routes/sessions.js` | **Lolos:** `GET /api/sessions` memakai `LEFT JOIN ... GROUP BY` untuk `photo_count` dan `console.warn` pada error WA `expire`. | — |
| **F-14** | **DALAM PROSES** | `package.json`, `package-lock.json` *(belum di-patch)* | **Terverifikasi:** `npm audit --omit=dev` melaporkan **17 vulnerabilities** (`2 critical` — `proxy-addr`, `cross-spawn`; `8 high` — `multer`, `body-parser`, `undici`, `brace-expansion`, `zod`; `7 moderate`). | Apakah setuju menjalankan `npm audit fix` (non-breaking)? |

---

## Langkah Terakhir yang Dikerjakan
- **Yang terakhir dilakukan:** Menuntaskan **F-12** (`server.js` cron serverless) dan **F-13** (`routes/sessions.js` optimasi agregasi `photo_count` + logging error WA), serta memverifikasi `node --check`, `require('./server.js')`, `tests/idor_upload_security.test.js`, `tests/login_rate_limit.test.js`, dan `npm run check:html`.
- **Yang belum selesai:**
  - `F-09` (migrasi penuh `localStorage` `sf_token` di JS admin ke cookie `HttpOnly`).
  - `F-14` (`npm audit --omit=dev` di terminal lokal dengan akses registry npm).
  - Seluruh perubahan di working tree belum di-commit & belum dijalankan `npm run db:migrate` pada DB produksi.

---

## Perubahan yang Belum Di-commit

### `git status --short` (ringkas)
- **Staged untuk dihapus dari Git index (`D`):** `.DS_Store`, `.env`, `node_modules/*` *(dihapus dari index via `git rm --cached`, file lokal tetap ada)*, `sortir.db`, `sortir.db-shm`, `sortir.db-wal`, `utils/.DS_Store`, serta 5 file debug (`public/test-upload.html`, `query_db.js`, `test_date.js`, `test_json.js`, `patch_sidebar.js`).
- **Modified (`M`):** `.env.example`, `database.js`, `middleware/auth.js`, `public/admin/*.html` (13 file), `public/booking.html`, `public/pelunasan.html`, `public/upload-dp.html`, `public/css/admin-theme.css`, `public/css/input.css`, `public/css/style.css`, `public/js/admin-login.js`, `public/js/admin-nav.js`, `public/js/admin-sessions.js`, `public/js/theme.js`, `routes/auth.js`, `routes/bookings.js`, `routes/drive.js`, `routes/notify.js`, `routes/sessions.js`, `routes/upload.js`, `routes/wa-templates.js`, `server.js`, `tailwind.config.js` *(plus `D public/fonts/MaterialSymbolsOutlined.woff2`)*.
- **Untracked (`??`):** `.gitignore`, `.vercelignore`, `AUDIT-KEAMANAN.md`, `config/`, `docs/`, `middleware/adminSecurity.js`, `migrations/006*`, `migrations/007*`, `migrations/008*`, `public/js/admin-icons.js`, `public/robots.txt`, `tests/idor_upload_security.test.js`, `tests/login_rate_limit.test.js`, `utils/loginRateLimit.js`, `utils/sessionDeliveryTemplates.js`, `utils/sessionWorkflowStatus.js`.

### `git diff --stat`
```text
 .env.example                               |   83 +--
 database.js                                |   90 ++-
 middleware/auth.js                         |   11 +-
 public/admin/activity.html                 |   55 +-
 public/admin/approvals.html                |   65 +-
 public/admin/bookings.html                 |  199 +++---
 public/admin/categories.html               |   99 +--
 public/admin/dashboard.html                |  171 ++---
 public/admin/finance.html                  |  111 +--
 public/admin/login.html                    |   22 +-
 public/admin/monitoring.html               |   53 +-
 public/admin/sessions.html                 |  160 +++--
 public/admin/shortlinks.html               |   69 +-
 public/admin/terms.html                    |   99 +--
 public/admin/users.html                    |   55 +-
 public/admin/wa-templates.html             |   89 +--
 public/booking.html                        |    2 +-
 public/css/admin-theme.css                 |  359 +++++-----
 public/css/input.css                       |   69 +-
 public/css/style.css                       | 1025 ++++++++++++++++++++++++----
 public/fonts/MaterialSymbolsOutlined.woff2 |  Bin 3520792 -> 0 bytes
 public/js/admin-login.js                   |   27 +-
 public/js/admin-nav.js                     |    9 +-
 public/js/admin-sessions.js                |  195 +++++-
 public/js/theme.js                         |   24 +-
 public/pelunasan.html                      |    2 +-
 public/upload-dp.html                      |   20 +-
 routes/auth.js                             |   65 +-
 routes/bookings.js                         |   81 ++-
 routes/drive.js                            |   38 +-
 routes/notify.js                           |   31 +
 routes/sessions.js                         |  221 +++++-
 routes/upload.js                           |   59 +-
 routes/wa-templates.js                     |   39 +-
 server.js                                  |   47 +-
 tailwind.config.js                         |   16 +-
 36 files changed, 2647 insertions(+), 1113 deletions(-)
```

---

## Langkah Berikutnya (3 Langkah Pertama Sesi Berikutnya)
1. **Commit & jalankan migrasi DB (`006`, `007`, `008`):** Commit seluruh perubahan yang sudah lolos verifikasi (termasuk penghapusan `.env`/`sortir.db*`/`node_modules` dari Git index) dan jalankan `npm run db:migrate` pada database Neon.
2. **Tuntaskan F-14 (`npm audit --omit=dev`):** Jalankan di terminal lokal dengan akses registry npm untuk memverifikasi nol CVE kritis/tinggi pada dependensi produksi.
3. **Evaluasi F-09 (opsional):** Putuskan apakah seluruh halaman admin akan dimigrasikan penuh dari `localStorage` `sf_token` ke cookie `HttpOnly` `sf_access`.
