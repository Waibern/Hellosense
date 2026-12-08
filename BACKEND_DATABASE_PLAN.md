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
- [x] Project Supabase aktif: `erxjgbgzfbzwvyhbzfpp` (`https://erxjgbgzfbzwvyhbzfpp.supabase.co`).
- [x] Jalankan `supabase/migrations/001_init.sql`, `002_production_sync.sql`, dan `003_pg_cron_mark_alpha.sql` ke project Supabase live.
- [x] Jalankan `supabase/seed.sql` untuk data awal (5 kelas, 5 staff, 1 gate `MAIN-A1`, 10 siswa, attendance, scans, leaves).
- [x] Storage bucket **`leave-attachments`** (private, 5 MB, MIME `image/*` & `application/pdf`) aktif dengan RLS per `auth.uid()` dan staff.
- [x] Ekstensi **`pg_cron`** dijadwalkan (`hellosense-daily-mark-alpha` setiap Senin–Jumat `05:05 UTC` / `12:05 WIB`).

### Fase 2 — Edge Functions (Operasi Privileged Server)
- [x] **`mint-gate-qr`** terdeploy ke `erxjgbgzfbzwvyhbzfpp` — menandatangani QR dinamis `HMAC-SHA256` memakai `gate.signing_secret`.
- [x] **`admin-manage-user`** terdeploy ke `erxjgbgzfbzwvyhbzfpp` — create/import siswa, reset password mobile, hapus siswa, dan create/delete staff.
- [x] Provisioning akun Auth (`scripts/provision-auth-users.mjs`) menautkan 5 staff & 10 siswa ke `auth.users`.

### Fase 3 — Integrasi Web Dashboard (`src/`)
- [x] `@supabase/supabase-js` terpasang dengan `.env.local` & `.env.example`.
- [x] `src/lib/supabase.ts`, `src/lib/supabaseMappers.ts`, dan layer `src/services/` (`authService`, `attendanceService`, `kioskService`, `adminService`) aktif.
- [x] `src/context/AttendanceContext.tsx` & seluruh halaman/modal terhubung live ke Supabase + Realtime (`hellosense-staff-live`), tanpa fitur demo/simulasi.

### Fase 4 — Integrasi Aplikasi Mobile (`mobile/`)
- [x] `@supabase/supabase-js` dan `react-native-url-polyfill` terpasang dengan `mobile/.env` & `mobile/.env.example`.
- [x] `mobile/src/lib/supabase.ts`, `mobile/src/lib/supabaseMappers.ts`, dan `mobile/src/services/studentService.ts` aktif.
- [x] `mobile/src/context/AttendanceContext.tsx`, `login.tsx`, `scanner.tsx`, `izin-sakit.tsx`, dan `profil.tsx` terhubung live ke Supabase Auth, `submit_scan`, Storage `leave-attachments`, dan Realtime, tanpa alat uji demo.

### Fase 5 — Verifikasi End-to-End & Deployment
- [x] Uji RLS & HMAC live: akun staff memanggil `mint-gate-qr`, akun siswa terblokir membaca `gate` langsung, `get_gate_status()` & `submit_scan()` terverifikasi.
- [x] Audit zero-demo, unit test (`npm test` 10/10 & `npm --prefix mobile test` 9/9), typecheck, dan production build Web (`vite build`) lulus.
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
