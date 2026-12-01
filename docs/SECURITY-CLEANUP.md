# Panduan Pembersihan Riwayat Git (Opsional — Manual)

> **Catatan:** Dokumen ini bersifat **opsional** dan dijalankan secara manual oleh pemilik repositori bila riwayat commit lama (seperti `.env` atau `sortir.db*` pada commit `0ba9c35`, `6979544`) perlu dihapus total dari history Git. Pastikan seluruh secret sudah dirotasi terlebih dahulu.

## Prasyarat
- Buat backup clone repositori sebelum menulis ulang history.
- Install `git-filter-repo` (mis. `brew install git-filter-repo` di macOS).
- Koordinasikan dengan seluruh anggota tim karena hash commit akan berubah.

## Langkah Manual
1. Clone mirror baru dari repositori:
   ```bash
   git clone --mirror https://github.com/jadiphotomoment-rgb/newjp.git newjp-cleanup.git
   cd newjp-cleanup.git
   ```
2. Hapus file sensitif dan `node_modules` dari seluruh riwayat commit:
   ```bash
   git filter-repo --invert-paths \
     --path .env \
     --path sortir.db \
     --path sortir.db-shm \
     --path sortir.db-wal \
     --path-glob 'node_modules/**'
   ```
3. Periksa kembali bahwa file sudah hilang dari seluruh history:
   ```bash
   git log --all --stat -- .env sortir.db
   ```
4. Jika hasil sudah sesuai, push ulang ke remote (dilakukan manual atas keputusan Anda):
   ```bash
   git push --force --all
   git push --force --tags
   ```
5. Minta semua kontributor melakukan re-clone bersih agar riwayat lama tidak ikut ter-push kembali.

