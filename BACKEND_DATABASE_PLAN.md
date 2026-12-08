# Rencana Implementasi Backend & Database — HelloSense (Supabase)

Dokumen ini menjadi panduan implementasi backend dan database **HelloSense** berbasis **Supabase** (PostgreSQL, Auth, Edge Functions, Storage, Realtime, dan `pg_cron`) untuk menghubungkan aplikasi **Web Dashboard (React 19 + Vite)** dan **Mobile Siswa (React Native + Expo)**.

---

## 1. Status Saat Ini vs Target Produksi

| Lapisan | Sudah Tersedia di Repo | Perlu Dikerjakan (Target Backend Live) |
| :--- | :--- | :--- |
| **Database Schema** | `supabase/migrations/001_init.sql` (6 tabel, RLS, trigger `updated_at`, view `today_attendance`, RPC `get_gate_status`, `submit_scan`, `review_leave`, `mark_alpha`, publikasi Realtime) | Jalankan migrasi & seed di project Supabase live; aktifkan `pg_cron` harian untuk `mark_alpha()` |
| **Seed Data** | `supabase/seed.sql` (5 staff, 1 gate `MAIN-A1`, 10 siswa, attendance hari ini, scan logs, leaves) | Hubungkan `auth.users` ke `staff.auth_user_id` & `students.auth_user_id` saat provisioning akun |
| **QR Dinamis (HMAC)** | Payload JSON dasar di `src/lib/utils.ts` (`buildStationQrPayload`) & validasi `requireDynamic` di `mobile/src/lib/attendance-engine.ts` | Buat Edge Function `mint-gate-qr` untuk menandatangani token QR (`HMAC-SHA256`) memakai `gate.signing_secret` di server |
| **Auth & Provisioning** | Mock login Web (`AttendanceContext.tsx`) & Mobile (`(auth)/login.tsx`, min 6 karakter) | Pasang `@supabase/supabase-js` + Supabase Auth (`signInWithPassword`); buat Edge Function admin untuk create user siswa/staff & reset password |
| **Storage Lampiran** | Simpan nama/URI lokal (`attachmentName` / `attachmentUrl`) | Buat bucket private `leave-attachments` + RLS policy agar bukti surat sakit/izin terunggah aman |
| **Sync Client State** | State lokal Web (`localStorage`) & Mobile (`AsyncStorage`) | Ganti mutasi mock menjadi query/RPC Supabase + subscribe `supabase_realtime` (`scans`, `attendance`, `leaves`) |

---

## 2. Arsitektur Database (6 Tabel Utama)

Sesuai `supabase/migrations/001_init.sql`, seluruh domain dipadatkan menjadi **6 tabel inti** agar ringan dipelihara dan mudah diaudit:

1. **`public.staff`**
   - Operator dashboard (`Admin`, `Coordinator`, `Homeroom Teacher`, `Gate Officer`).
   - Kolom kunci: `id (PK)`, `auth_user_id (UK -> auth.users)`, `name`, `email (UK)`, `role`, `homeroom_class`, `room`, `is_active`.
2. **`public.students`**
   - Data induk siswa, kontak wali, status akun (`Active` / `Suspended` / `Graduated`), dan tautan akun mobile.
   - Kolom kunci: `id (PK)`, `auth_user_id (UK -> auth.users)`, `student_code (UK, misal STD2026101)`, `name`, `email (UK)`, `class_group`, `homeroom`, `guardian_name`, `guardian_phone`, `account_status`, `allowed_zones`.
3. **`public.gate`**
   - Konfigurasi **1 gerbang sekolah** (`id = 1`, `MAIN-A1` / `Main Gate QR A1`), termasuk jadwal bel (`bell_start_min = 420` / `07:00`, `bell_grace_min = 0`), batas alpha (`alpha_cutoff_min = 720` / `12:00`), `qr_mode` (`Dynamic 5s`), `refresh_interval_sec`, `timezone` (`Asia/Jakarta`), dan `signing_secret` rahasia.
4. **`public.scans`**
   - Audit log permanen setiap percobaan scan (`Granted`, `Denied - Expired QR`, `Denied - Suspended Account`, `Denied - Unknown Student`, `Denied - On Approved Leave`).
5. **`public.attendance`**
   - Presensi harian siswa (**unique `(student_id, attendance_date)`**). Menyimpan `presence` (`Check-In` / `Absent`), `status` (`Punctual`, `Late Check-in`, `Excused`, `Sick Leave`, `Alpha`, `Awaiting QR`), `check_in_at`, `recap_status`, dan `approved_by`.
6. **`public.leaves`**
   - Pengajuan izin & sakit (`Excused Leave`, `Sick Leave`, `School Activity`, `Half-Day Pass`), rentang `start_date..end_date`, `days`, `reason`, `attachment_name`, `attachment_url`, `approval_status` (`Pending` / `Approved` / `Declined`), dan `reviewed_by`.

### View & Fungsi RPC Bawaan SQL
- **View `public.today_attendance` (`security_invoker = true`)**: menggabungkan `students` + `attendance` hari ini + pengajuan `Pending` aktif untuk menampilkan status real-time (`Awaiting QR` sebelum `12:00`, otomatis `Alpha` setelah `12:00` jika tanpa presensi/izin).
- **`public.get_gate_status()`**: RPC aman untuk client (mengembalikan konfigurasi gerbang + `scans_today` **tanpa mengekspos `signing_secret`**).
- **`public.submit_scan(...)`**: validasi gerbang online, identifikasi siswa dari `auth.uid()` (atau `p_student_code` jika staff), verifikasi `expires_at` + HMAC signature, cek status `Suspended`, tolak double-scan (`Already Checked In`), tolak scan saat izin disetujui (`Denied - On Approved Leave`), hitung `Punctual` vs `Late Check-in`, lalu tulis atomik ke `scans` dan `attendance`.
- **`public.review_leave(p_leave_id, p_decision)`**: mengubah status izin menjadi `Approved` / `Declined` sekaligus menyinkronkan baris `attendance` pada seluruh rentang `start_date..end_date` tanpa menimpa record yang sudah `Check-In`.
- **`public.mark_alpha(p_date)`**: menandai siswa aktif yang belum check-in setelah `alpha_cutoff_min` (`12:00`) sebagai `Alpha` (atau `Awaiting QR` bila ada izin `Pending`, atau `Sick Leave`/`Excused` bila izin `Approved`).

---

## 3. Keamanan & Row-Level Security (RLS)

1. **Staff (`public.is_staff()`)**
   - Diakui melalui JWT `app_metadata.role` atau baris aktif di `public.staff` (`auth_user_id = auth.uid()` dan `is_active = true`).
   - Memiliki akses penuh CRUD pada `staff`, `students`, `gate`, `scans`, `attendance`, dan `leaves`.
2. **Siswa (`public.current_student_id()`)**
   - Hanya dapat `SELECT` profil sendiri (`students`), log scan sendiri (`scans`), kehadiran sendiri (`attendance`), dan izin sendiri (`leaves`).
   - Hanya dapat `INSERT` ke `leaves` untuk dirinya sendiri dengan `approval_status = 'Pending'`.
   - Tidak memiliki akses `SELECT` langsung ke tabel `gate` (mencegah kebocoran `signing_secret`); siswa membaca status gerbang lewat `get_gate_status()` dan mengirim scan lewat `submit_scan()`.

---

## 4. Rencana Tahapan Implementasi

### Fase 1 — Provisioning Project & Database Supabase
- [ ] Buat project baru di Supabase Dashboard (region terdekat: Singapore `ap-southeast-1`).
- [ ] Jalankan `supabase/migrations/001_init.sql` via Supabase CLI (`supabase db push`) atau SQL Editor.
- [ ] Jalankan `supabase/seed.sql` untuk data demo awal.
- [ ] Buat Storage bucket **`leave-attachments`** (private, batas ukuran file 5 MB, MIME `image/*` dan `application/pdf`) dengan policy: siswa bisa upload ke folder `<auth.uid()>/*`, staff bisa baca semua file.
- [ ] Aktifkan ekstensi **`pg_cron`** dan jadwalkan `select public.mark_alpha();` berjalan otomatis setiap hari kerja pukul `12:05` WIB (`05:05 UTC` Mon–Fri).

### Fase 2 — Edge Functions (Operasi Privileged Server)
Karena `signing_secret` dan `SUPABASE_SERVICE_ROLE_KEY` tidak boleh masuk ke bundle Web maupun APK Mobile, buat **3 Supabase Edge Functions** di `supabase/functions/`:

1. **`mint-gate-qr`** *(Khusus Staff / Kiosk Gate)*
   - Verifikasi caller adalah staff (`is_staff`).
   - Baca `station_code`, `qr_mode`, `refresh_interval_sec`, dan `signing_secret` dari `public.gate`.
   - Buat `nonce` acak, `expires_at = now() + refresh_interval_sec`, lalu hitung `signature = HMAC_SHA256(secret, "${station_code}|${nonce}|${unix_exp}")`.
   - Kembalikan JSON siap render QR oleh `StationsPage` & `QrKioskModal`:
     ```json
     {
       "app": "hellosense",
       "station_id": "st-a1",
       "station_code": "MAIN-A1",
       "location": "Main Gate QR A1",
       "token": "HS-QR-8F2K9P",
       "expires_at": "2026-12-08T01:20:05.000Z",
       "sig": "<hex-hmac-sha256>"
     }
     ```
2. **`admin-manage-user`** *(Khusus Admin)*
   - Membuat akun Supabase Auth untuk siswa baru (saat tambah siswa / import CSV) atau staff baru, sekaligus mengisi `auth_user_id` di tabel `students` / `staff`.
   - Menangani reset password mobile siswa (`EmployeeDetailModal` -> tab `Account`) dan update `app_metadata.role` staff.
3. **`delete-user-account`** *(Opsional — Admin)*
   - Sinkron penghapusan akun Auth saat siswa/staff dihapus permanen.

### Fase 3 — Integrasi Web Dashboard (`src/`)
- [ ] Install `@supabase/supabase-js` di root project (`package.json`).
- [ ] Tambah `.env.example` dan konfigurasi env Vite: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- [ ] Buat `src/lib/supabase.ts` (client singleton + helper type).
- [ ] Buat layer repository/service di `src/services/`:
  - `authService.ts`: login/logout staff via `supabase.auth.signInWithPassword` + verifikasi record `public.staff`.
  - `attendanceService.ts`: fetch `today_attendance`, riwayat `attendance` untuk `AttendanceRecapPage`, `scans`, `gate`, dan `leaves`.
  - `kioskService.ts`: polling Edge Function `mint-gate-qr` tiap 4–5 detik pada `StationsPage` & `QrKioskModal`.
- [ ] Update `src/context/AttendanceContext.tsx`:
  - Gunakan mode **Supabase Live** jika env tersedia (dengan fallback mode Demo lokal bila env kosong agar preview offline tetap jalan).
  - Ganti `simulateQrScan` -> `supabase.rpc('submit_scan', ...)` dan `updateLeaveStatus` -> `supabase.rpc('review_leave', ...)`.
  - Pasang channel `supabase.channel('hellosense-live')` untuk listen perubahan `INSERT/UPDATE` pada `scans`, `attendance`, dan `leaves` secara real-time.

### Fase 4 — Integrasi Aplikasi Mobile (`mobile/`)
- [ ] Install `@supabase/supabase-js` dan `react-native-url-polyfill` di `mobile/package.json`.
- [ ] Tambah env Expo: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- [ ] Buat `mobile/src/lib/supabase.ts` menggunakan `AsyncStorage` sebagai auth session storage (`persistSession: true`, `autoRefreshToken: true`).
- [ ] Update `mobile/src/context/AttendanceContext.tsx`:
  - `login()` memanggil `supabase.auth.signInWithPassword` dan mengambil profil dari `public.students` + status gate dari `get_gate_status()`.
  - `scanQrAttendance()` memvalidasi format payload via `parseQrPayload(..., { requireDynamic: true })`, lalu mengirim `expires_at`, `token` (nonce), dan `sig` ke `supabase.rpc('submit_scan', ...)`.
  - `submitLeaveRequest()` upload file lampiran ke bucket `leave-attachments` (jika ada), lalu `insert` ke `public.leaves` dan gunakan helper mapping dari `mobile/src/lib/attendance-engine.ts` (`toSupabaseLeaveType`, `fromSupabaseAttendanceStatus`, dll.).
  - Subscribe Realtime pada `attendance` dan `leaves` milik siswa (`filter: student_id=eq.<id>`) agar notifikasi persetujuan izin muncul instan di tab Riwayat/Pemberitahuan.

### Fase 5 — Verifikasi End-to-End & Deployment
- [ ] Uji RLS dengan 2 sesi berbeda (1 akun Staff, 1 akun Siswa) untuk memastikan siswa tidak bisa membaca `gate.signing_secret` atau data siswa lain.
- [ ] Uji skenario scan QR di `StationsPage` (Kiosk 5s) -> kamera `mobile/src/app/scanner.tsx` -> pastikan scan berhasil dalam < 5 detik dan langsung tampil di `DashboardPage` Live Feed.
- [ ] Uji scan ulang di hari sama -> pastikan `submit_scan` mengembalikan `Already Checked In` tanpa mengubah jam masuk awal.
- [ ] Uji pengajuan izin di Mobile -> Approve di Web `LeavesPage` -> verifikasi status siswa berubah dan tidak tertimpa oleh `mark_alpha()`.
- [ ] Deploy Web ke Vercel/Netlify dengan env production, dan build Mobile APK/preview via EAS Build.

---

## 5. Kontrak Variabel Lingkungan (`.env`)

### Web (`.env.local`)
```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<supabase-anon-key>
```

### Mobile (`mobile/.env`)
```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<supabase-anon-key>
```

### Edge Functions (Supabase Secrets)
```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```
