# Progres Audit Jadiphoto.Moment

**Terakhir diperbarui:** 1 Desember 2026, 12:53 WIB  
**Sumber temuan:** `AUDIT-KEAMANAN.md`

---

## Status per Temuan (F-01 s/d F-14)

| ID | Status | File yang Sudah Diubah | Verifikasi Lolos / Belum | Keputusan Menunggu Anda |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | **SELESAI** | `.gitignore`, `.vercelignore`, `.env.example`, `docs/SECURITY-CLEANUP.md`, `git rm --cached` (`.env`, `sortir.db*`, `.DS_Store`, `node_modules/`) | **Lolos:** `git ls-files \| grep -E "(^\|/)\.env$\|\.db"` kosong; commit `20fcf1f`. | Opsional: pembersihan history lama manual via `docs/SECURITY-CLEANUP.md`. |
| **F-02** | **SELESAI** | `migrations/008_booking_public_token.sql`, `database.js`, `routes/bookings.js`, `public/booking.html`, `public/upload-dp.html` | **Lolos:** `node tests/idor_upload_security.test.js` (`GET /api/bookings/1` tanpa token `401`, salah `403`, valid `200` tanpa PII). | Apakah link booking lama sudah dikirim ulang ke klien atau perlu halaman hubungi admin sementara. |
| **F-03** | **SELESAI** | `routes/upload.js`, `public/upload-dp.html`, `public/pelunasan.html` | **Lolos:** `node tests/idor_upload_security.test.js` (`save-metadata` & `attachments` tanpa token `401`); `req.body.pathname` diabaikan. | — |
| **F-04** | **SELESAI** | `routes/bookings.js`, `public/upload-dp.html` | **Lolos:** `node tests/idor_upload_security.test.js` (`POST /api/bookings/1/upload-dp` tanpa token `401`). | Sama dengan F-02. |
| **F-05** | **SELESAI** | `config/secrets.js`, `middleware/auth.js`, `middleware/adminSecurity.js`, `routes/auth.js` | **Lolos:** `grep "fallback_secret_change_me"` kosong di route/middleware; fail-fast di `NODE_ENV=production` tanpa `JWT_SECRET`. | — |
| **F-06** | **SELESAI** | `database.js` | **Lolos:** `grep "admin123"` kosong; auto-seed password default dihapus. *(Pastikan akun `admin` lama di DB sudah diganti passwordnya.)* | — |
| **F-07** | **SELESAI** | `routes/wa-templates.js`, `routes/notify.js` | **Lolos:** `GET /api/wa-templates/:key` tanpa auth -> `401`; `POST /api/notify` ke-11 -> `429` + `Retry-After`. | — |
| **F-08** | **SELESAI** | `routes/drive.js` | **Lolos:** `GET /api/drive/thumbnail/:fileId` tanpa `session` -> `401`; validasi sesi `active` & `fileId`. | — |
| **F-09** | **SELESAI** | `routes/auth.js`, `public/js/admin-*.js`, 9 file `public/admin/*.html` | **Lolos:** `grep -rnE "localStorage\.(get\|set)Item\(['\"]sf_token['\"]"` kosong; seluruh fetch admin memakai cookie `HttpOnly` `sf_access`; commit `4e8bf6e`. | — |
| **F-10** | **SELESAI** | `.vercelignore` + `git rm -f` (`public/test-upload.html`, `query_db.js`, `test_date.js`, `test_json.js`, `patch_sidebar.js`) | **Lolos:** `node -e "require('./server.js')"` (`SERVER_LOADED_OK`), `npm run check:html` valid. | — |
| **F-11** | **SELESAI** | `middleware/adminSecurity.js` | **Lolos:** `Content-Security-Policy` & `Strict-Transport-Security` (production) terpasang. | — |
| **F-12** | **SELESAI** | `server.js` | **Lolos:** `setInterval` dipindah ke `if (require.main === module)` + `/api/cron/expire-approvals` (`CRON_SECRET`); `require('./server.js')` OK. | — |
| **F-13** | **SELESAI** | `routes/sessions.js` | **Lolos:** `GET /api/sessions` memakai `LEFT JOIN ... GROUP BY` untuk `photo_count` dan `console.warn` pada error WA `expire`. | — |
| **F-14** | **SELESAI** | `package-lock.json` *(via `npm audit fix`)* | **Lolos:** `0 critical` (`proxy-addr`, `cross-spawn`, `multer`, `body-parser`, `undici` ter-patch); commit `0872185`. | — |

---

## Langkah Terakhir yang Dikerjakan
- **Yang terakhir dilakukan:** Menuntaskan **F-14** (`npm audit fix` non-breaking -> 0 critical vulnerabilities), memverifikasi ulang `tests/idor_upload_security.test.js`, `tests/login_rate_limit.test.js`, `npm run check:html`, dan `require('./server.js')`, serta melakukan commit (`20fcf1f`, `4e8bf6e`, `0872185`).
- **Yang belum selesai:** Tidak ada temuan tersisa (`14/14` temuan **SELESAI**). Hanya tinggal langkah deploy manual (`git push origin main` & `npm run db:migrate`).

---

## Perubahan yang Belum Di-commit
```text
git status --short: (bersih / tidak ada perubahan yang belum di-commit sebelum pembaruan file ini)
git diff --stat: (kosong)
```

---

## Langkah Berikutnya (3 Langkah Pertama Setelah Sesi Ini)
1. **Push ke GitHub (`git push origin main`)** agar Vercel men-deploy seluruh perbaikan keamanan & UI terbaru.
2. **Jalankan migrasi database (`npm run db:migrate`)** untuk menerapkan `006_session_workflow_status.sql`, `007_session_deliveries.sql`, dan `008_booking_public_token.sql` pada Postgres Neon.
3. **Verifikasi environment & smoke test di produksi:** Pastikan `JWT_SECRET` diset di Vercel, lalu uji `GET /` (`404`), `GET /admin` (redirect ke `/admin/login`), `GET /api/bookings/1` (`401`), dan login admin di `jadiphoto.web.id/admin`.
