# Laporan Audit Keamanan, File Terekspose, & Performa — Jadiphoto.Moment

**Tanggal Audit:** 1 Desember 2026  
**Stack Aktual:** Node.js + Express (`server.js`) + PostgreSQL (Neon) + Vercel (`vercel.json`)  
**Domain:** `jadiphoto.web.id`  
**Status:** Tahap Audit (READ-ONLY terhadap kode aplikasi)

---

## 1. Ringkasan Eksekutif

- **Total Temuan:** **14 Temuan**
  - 🔴 **Kritis:** 4
  - 🟠 **Tinggi:** 5
  - 🟡 **Sedang:** 4
  - 🔵 **Rendah:** 1
- **3 Risiko Teratas:**
  1. **`F-01` (Kritis):** `.env` dan database lokal `sortir.db*` ter-track dan pernah di-commit berulang kali ke Git (`.gitignore` tidak ada).
  2. **`F-02` & `F-04` (Kritis):** IDOR pada `GET /api/bookings/:id` dan `POST /api/bookings/:id/upload-dp` menggunakan ID integer berurutan tanpa autentikasi maupun token acak.
  3. **`F-03` (Kritis):** Endpoint upload (`POST /api/upload/file`, `POST /api/upload/save-metadata`, `GET /api/upload/attachments/:bookingId`) terbuka tanpa autentikasi dan menerima `pathname` dari client.

---

## 2. Peta Sistem Singkat

| Komponen | Lokasi / Detail |
| :--- | :--- |
| **Entry & Deploy** | `vercel.json` -> `server.js` |
| **Middleware Keamanan** | `middleware/adminSecurity.js`, `middleware/auth.js`, `middleware/requestId.js` |
| **Database & Storage** | PostgreSQL (Neon), Vercel Blob (`@vercel/blob`), Google Drive API (`googleapis`) |
| **Layanan Pihak Ketiga** | Fonnte WhatsApp (`api.fonnte.com`), Google OAuth & Drive |
| **Environment Variables** | `DATABASE_URL`, `JWT_SECRET`, `FONNTE_TOKEN`, `BLOB_READ_WRITE_TOKEN`, `GOOGLE_DRIVE_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `ADMIN_WA_NUMBER`, `ADMIN_WHATSAPP`, `BASE_URL`, `ADMIN_PATH`, `ADMIN_IP_ALLOWLIST`, `ADMIN_REQUIRE_CF_ACCESS`, `LOGIN_RATE_LIMIT_ENABLED`, `LOGIN_RATE_LIMIT_MAX`, `LOGIN_RATE_LIMIT_WINDOW_MINUTES`, `RBAC_ENABLED`, `NODE_ENV`, `PORT`, `VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL` |

---

## 3. Pengelompokan Temuan Berdasarkan Tingkat Keparahan

### 🔴 Kelompok Kritis (Harus Ditangani Segera)

| ID | Kategori | Lokasi | Deskripsi & Bukti | Dampak | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-01** | File Terekspose & Secret | `.env`, `.gitignore` (hilang), `git log` | Tidak ada `.gitignore`; `git ls-files` menunjukkan `.env`, `sortir.db`, `sortir.db-shm`, `sortir.db-wal` ter-track dan masuk riwayat commit (`0ba9c35`, `6979544`). | Seluruh secret produksi (`DATABASE_URL`, `JWT_SECRET`, Fonnte, Google, Blob) bocor di riwayat Git. | Terbukti dari kode |
| **F-02** | IDOR / Kebocoran PII | `routes/bookings.js:325-369` | `router.get('/:id', ...)` tanpa auth memakai ID integer berurutan (`WHERE b.id = $1`) dan mengembalikan `client_name`, `client_phone`, `form_data`, `payments`, `attachments`. | Siapa pun dapat menyedot seluruh data pribadi klien via enumerasi `/api/bookings/1,2,3...`. | Terbukti dari kode |
| **F-03** | Broken Access Control / Upload | `routes/upload.js:98-126, 184-206, 215-225` | `POST /api/upload/file`, `POST /api/upload/save-metadata`, dan `GET /api/upload/attachments/:bookingId` tanpa `auth`; `pathname` diambil dari `req.body.pathname` dengan `addRandomSuffix: false`. | Publik bisa upload file sembarangan ke Vercel Blob, menimpa path, dan mengintip lampiran booking lain. | Terbukti dari kode |
| **F-04** | Manipulasi Pembayaran | `routes/bookings.js:378-420` | `POST /api/bookings/:id/upload-dp` tanpa token kepemilikan booking; hanya memeriksa integer ID dan `blobUrl.includes('blob.vercel-storage.com')`. | Pihak luar bisa menyisipkan bukti transfer DP palsu ke booking milik klien lain. | Terbukti dari kode |

#### Langkah Perbaikan & Verifikasi (Kritis)
- **F-01:** Buat `.gitignore` dan `.vercelignore`, jalankan `git rm --cached .env sortir.db*`, bersihkan riwayat Git bila repo pernah publik, lalu rotasi seluruh secret. Verifikasi: `git ls-files | grep -E "^\.env$|sortir\.db"` kosong.
- **F-02 & F-04:** Tambahkan kolom `public_token` acak (32+ byte hex) pada `bookings`; wajibkan `public_token` yang cocok atau `auth` admin untuk `GET /api/bookings/:id` dan `POST /api/bookings/:id/upload-dp`. Verifikasi: `curl -i https://jadiphoto.web.id/api/bookings/1` tanpa token/auth harus `401`/`403`.
- **F-03:** Wajibkan `auth` atau `public_token` / `pelunasan.token` pada `POST /api/upload/file` & `save-metadata`, abaikan `req.body.pathname` dari client (generate path acak di server), dan wajibkan `auth` pada `GET /api/upload/attachments/:bookingId`. Verifikasi: `curl -X POST https://jadiphoto.web.id/api/upload/file` tanpa token harus `401`/`403`.

---

### 🟠 Kelompok Tinggi

| ID | Kategori | Lokasi | Deskripsi & Bukti | Dampak | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-05** | Kriptografi / Auth | `middleware/auth.js:8`, `middleware/adminSecurity.js:7`, `routes/auth.js:19` | Fallback hardcoded `process.env.JWT_SECRET \|\| 'fallback_secret_change_me'`. | Jika `JWT_SECRET` kosong di env, attacker bisa memalsukan token Owner. | Terbukti dari kode |
| **F-06** | Kredensial Default | `database.js:808-811` | Seeding user default `admin` dengan password `admin123` di tabel `admins`. | Pengambilalihan akun admin jika record default masih aktif di DB. | Terbukti dari kode (runtime perlu verifikasi) |
| **F-07** | Access Control & Rate Limit | `routes/wa-templates.js:23`, `routes/notify.js:51` | `GET /api/wa-templates/:key` tanpa `auth`; `POST /api/notify` tanpa rate limit. | Template internal terbaca publik; endpoint `notify` dapat dipakai spam WA admin bila `sessionUuid` diketahui. | Terbukti dari kode |
| **F-08** | Akses Foto / Proxy | `routes/drive.js:139-160` | `GET /api/drive/thumbnail/:fileId` mem-proxy gambar Google Drive tanpa memverifikasi keterkaitan `fileId` dengan sesi aktif. | File Google Drive publik mana pun bisa di-proxy lewat domain aplikasi. | Terbukti dari kode |
| **F-09** | Session / XSS Surface | `public/js/admin-login.js:98` | Token JWT `sf_token` disimpan di `localStorage` untuk header `Authorization`. | Jika terjadi XSS di domain yang sama, token admin dapat dicuri (walau cookie `sf_access` sudah `HttpOnly`). | Terbukti dari kode |

#### Langkah Perbaikan & Verifikasi (Tinggi)
- **F-05 & F-06:** Hapus fallback `'fallback_secret_change_me'` di production (fail-fast saat startup jika `JWT_SECRET` kosong) dan nonaktifkan auto-seed `admin123` di production.
- **F-07 & F-08:** Tambahkan `auth` pada `GET /api/wa-templates/:key`, pasang rate limiter di `POST /api/notify`, dan validasi `sessionUuid` / `fileId` di `GET /api/drive/thumbnail/:fileId`.
- **F-09:** Audit seluruh `innerHTML` di JS admin dan migrasi bertahap agar API admin membaca cookie `HttpOnly` `sf_access` tanpa menyimpan token di `localStorage`.

---

### 🟡 Kelompok Sedang

| ID | Kategori | Lokasi | Deskripsi & Bukti | Dampak | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-10** | File Debug Terekspose | `public/test-upload.html`, `query_db.js`, `test_date.js`, `test_json.js` | File uji/debug berada di `public/` dan root repo (ter-track di Git). | Halaman `/test-upload` dapat diakses publik di domain produksi. | Terbukti dari kode |
| **F-11** | Security Headers | `middleware/adminSecurity.js:76-88` | Belum ada header `Content-Security-Policy` (CSP) dan `Strict-Transport-Security` (HSTS). | Perlindungan layer browser terhadap XSS dan downgrade HTTPS belum lengkap. | Terbukti dari kode |
| **F-12** | Serverless Runtime Bug | `server.js:73-80` | `setInterval(..., 60 * 60 * 1000)` di top-level Express pada deployment serverless Vercel. | Cron in-memory tidak persisten di serverless dan memicu eksekusi tidak menentu saat cold start. | Terbukti dari kode |
| **F-13** | Performa DB & Error Handling | `routes/sessions.js:84, 441` | Correlated subquery `SELECT COUNT(*) FROM selections` per baris sesi; `.catch(() => {})` menelan error WA pada beberapa jalur notifikasi. | Query melambat saat data sesi bertambah; kegagalan WA selain `send-message` tidak tercatat. | Terbukti dari kode |

---

### 🔵 Kelompok Rendah

| ID | Kategori | Lokasi | Deskripsi & Bukti | Dampak | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-14** | CVE Dependensi | `package.json`, `package-lock.json` | `npm audit --omit=dev` gagal dijalankan di sandbox (`SecItemCopyMatching failed -50`). | Kerentanan CVE pada paket pihak ketiga belum terverifikasi. | Perlu verifikasi di runtime |

---

## 4. Pengelompokan Berdasarkan Domain Masalah

| Domain | ID Temuan | Fokus Utama |
| :--- | :--- | :--- |
| **File Terekspose & Secret** | `F-01`, `F-05`, `F-06`, `F-10` | `.gitignore`, hapus `.env`/`sortir.db`/`test-upload.html` dari repo, hapus fallback secret & default password |
| **Otorisasi & IDOR Data Klien** | `F-02`, `F-04`, `F-07`, `F-08` | Tambah `public_token` booking, kunci `wa-templates/:key`, rate limit `notify`, validasi `drive/thumbnail` |
| **Upload & Storage** | `F-03` | Autentikasi upload, abaikan `pathname` dari client, kunci `attachments/:bookingId` |
| **Session, Header, & Runtime** | `F-09`, `F-11`, `F-12`, `F-13`, `F-14` | Migrasi dari `localStorage`, tambah CSP/HSTS, pindahkan cron ke Vercel Cron, optimasi subquery, `npm audit` |

---

## 5. Daftar File yang Harus Dihapus / Diblokir dari Deploy

- **Hapus dari Git & abaikan di `.gitignore`:**
  - `.env`
  - `sortir.db`, `sortir.db-shm`, `sortir.db-wal`
  - `.DS_Store`, `utils/.DS_Store`
- **Hapus dari `public/` dan root (debug/scratch):**
  - `public/test-upload.html`
  - `query_db.js`, `test_date.js`, `test_json.js`, `patch_sidebar.js`
- **Tambahkan `.gitignore` dan `.vercelignore`** untuk memblokir `node_modules/`, `.env*`, `uploads/`, dan `tests/`.

---

## 6. Environment Variables yang Wajib Dirotasi

Karena `.env` pernah masuk riwayat Git, rotasi seluruh kredensial berikut:
1. `DATABASE_URL` (ubah password user Postgres Neon)
2. `JWT_SECRET` (buat string acak baru minimal 64 karakter)
3. `FONNTE_TOKEN`
4. `BLOB_READ_WRITE_TOKEN`
5. `GOOGLE_CLIENT_SECRET` & `GOOGLE_DRIVE_API_KEY`

---

## 7. Urutan Prioritas Perbaikan

1. **Hari Ini (Darurat):** Rotasi seluruh secret di atas, buat `.gitignore` + `.vercelignore`, hapus `.env`, `sortir.db*`, dan `public/test-upload.html` dari Git, serta hapus fallback `JWT_SECRET` di production.
2. **Minggu Ini:** Tutup IDOR `GET /api/bookings/:id`, `POST /api/bookings/:id/upload-dp`, `GET /api/upload/attachments/:bookingId`, kunci `POST /api/upload/file` (wajib token + `pathname` dari server), tambah `auth` di `GET /api/wa-templates/:key`, dan pasang rate limit pada `POST /api/notify`.
3. **Bulan Ini:** Optimasi subquery `selections` di `GET /api/sessions`, pindahkan `expireAll()` ke Vercel Cron Job, tambahkan header CSP & HSTS, serta jalankan `npm audit` di mesin dengan akses registry npm.

