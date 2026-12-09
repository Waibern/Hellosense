<p align="center">
  <a href="https://waibern.github.io/Hellosense/">
    <img src="./src/assets/hellosense-icon.png" width="80" height="80" alt="Logo HelloSense" />
  </a>
</p>

<h1 align="center">HelloSense</h1>

<p align="center">Absensi sekolah pakai QR dinamis, langsung dari HP siswa ke dashboard guru.</p>

<p align="center">
  <a href="https://waibern.github.io/Hellosense/"><strong>Demo Web</strong></a> ·
  <a href="https://github.com/Waibern/Hellosense/releases/latest/download/HelloSense.apk">Android APK</a> ·
  <a href="https://github.com/Waibern/Hellosense/releases">Releases</a> ·
  <a href="./PRODUCT.md">Produk</a> ·
  <a href="./DESIGN.md">Desain</a> ·
  <a href="./BACKEND_DATABASE_PLAN.md">Database</a>
</p>

<p align="center">
  <a href="https://waibern.github.io/Hellosense/">
    <img src="./src/assets/hellosense-readme-preview.png" width="100%" alt="Dashboard web HelloSense di desktop berdampingan dengan aplikasi mobile siswa" />
  </a>
</p>

Siswa scan QR di gerbang sekolah lewat HP. Begitu masuk, data absen langsung muncul di dashboard web buat admin, koordinator, wali kelas, dan petugas gerbang.

Dibangun pakai React + Vite (web), Expo / React Native (Android, iOS, Web), dan Supabase + PostgreSQL.

## Yang didapat

- **QR berubah terus.** Kios gerbang muter token tiap beberapa detik lewat [`mint-gate-qr`](./supabase/functions/mint-gate-qr) dan diverifikasi server (`submit_scan`). Screenshot QR lama langsung ditolak.
- **HP dan web nyambung.** Satu backend Supabase. Siswa scan atau kirim izin dari HP, wali kelas langsung lihat status dan notifikasinya di web.
- **Fitur siswa lengkap.** Cek status hari ini, kalender bulanan (`Hadir`, `Terlambat`, `Izin`, `Sakit`, `Alpha`), sampai upload surat izin/sakit dari kamera atau galeri.
- **Kontrol staf di web.** Ada mode kios QR Gate, grafik jam masuk & ketepatan waktu, override absen manual, approval izin, dan ekspor rekap.
- **Alpha otomatis.** Siswa yang belum scan atau izin lewat batas jam langsung ditandai `Alpha` oleh `pg_cron` (`mark_alpha`).
- **Bisa dicoba langsung.** Buka [demo web](https://waibern.github.io/Hellosense/) dan klik **Demo** buat lihat semua halaman tanpa bikin akun.

## Unduh & Jalanin

| Platform | Link |
| --- | --- |
| Dashboard Web (Demo) | [waibern.github.io/Hellosense](https://waibern.github.io/Hellosense/) |
| Android (APK) | [HelloSense.apk (v1.0.0)](https://github.com/Waibern/Hellosense/releases/latest/download/HelloSense.apk) |
| Semua Rilis | [GitHub Releases](https://github.com/Waibern/Hellosense/releases) |

### Supabase

Jalankan SQL di [`supabase/migrations/`](./supabase/migrations/) (`001_init.sql`–`005_gender_avatars.sql`) lalu [`supabase/seed.sql`](./supabase/seed.sql), deploy `mint-gate-qr` & `admin-manage-user`, dan bikin akun awal:

```bash
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
PROVISION_DEFAULT_PASSWORD=<password-awal> \
node scripts/provision-auth-users.mjs
```

### Web

Salin [`.env.example`](./.env.example) ke `.env.local`, isi kredensial Supabase, lalu:

```bash
npm install
npm run dev
```

### Mobile

Salin [`mobile/.env.example`](./mobile/.env.example) ke `mobile/.env`, isi kredensial Supabase, lalu:

```bash
cd mobile && npm install
npm run web      # Expo Web
npm run android  # Android
npm run ios      # iOS
```

Build APK rilis: `cd mobile/android && ./gradlew assembleRelease`.

## Docs

- [`PRODUCT.md`](./PRODUCT.md) — alur produk & kebutuhan peran
- [`DESIGN.md`](./DESIGN.md) — warna, tipografi, & aturan UI
- [`BACKEND_DATABASE_PLAN.md`](./BACKEND_DATABASE_PLAN.md) — skema tabel, RLS, & RPC

## Catatan

- Cek & tes lokal: `npm test && npm run build` (web), `cd mobile && npm test && npx tsc --noEmit` (mobile).
- Jangan jalankan ulang `001_init.sql` / `seed.sql` di database aktif, dan jangan commit `.env.local`, `mobile/.env`, service role key, atau keystore rilis.
