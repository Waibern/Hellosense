<p align="center">
  <img src="src/assets/dashboard-ipad-preview.png" alt="Dashboard web HelloSense" width="100%">
</p>

<h1 align="center">HelloSense</h1>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232A?logo=react&amp;logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&amp;logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind%20CSS-06B6D4?logo=tailwindcss&amp;logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Expo-000020?logo=expo&amp;logoColor=white" alt="Expo">
  <img src="https://img.shields.io/badge/React%20Native-20232A?logo=react&amp;logoColor=61DAFB" alt="React Native">
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&amp;logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&amp;logoColor=white" alt="PostgreSQL">
</p>

HelloSense adalah platform presensi siswa berbasis QR Code dinamis dengan aplikasi mobile siswa (Android, iOS, dan Web) serta dashboard web untuk admin, koordinator, wali kelas, dan petugas gerbang. Proyek ini berisi dashboard web React + Vite, aplikasi mobile Expo / React Native, migrasi skema PostgreSQL, serta Supabase Edge Functions.

## Demo & Unduh aplikasi

- **Demo UI Dashboard Web (GitHub Pages)**: [https://waibern.github.io/Hellosense/](https://waibern.github.io/Hellosense/) — klik **Masuk (Demo)** di halaman login untuk mencoba seluruh antarmuka tanpa akun.
- **Aplikasi Android (APK)**: [HelloSense.apk (v1.0.0)](https://github.com/Waibern/Hellosense/releases/latest/download/HelloSense.apk) — atau lihat daftar rilis di [GitHub Releases](https://github.com/Waibern/Hellosense/releases).

## Fitur

### Aplikasi mobile (Android & iOS)

- Masuk menggunakan akun siswa Supabase dengan pemulihan sesi otomatis dan reset kata sandi.
- Pindai QR Code dinamis gerbang sekolah melalui kamera langsung dari tombol QR di tengah bilah navigasi atau kartu beranda.
- Lihat status presensi hari ini, ringkasan kehadiran bulanan, dan aktivitas terbaru secara real-time.
- Telusuri kalender presensi bulanan lengkap dengan indikator status (`Hadir`, `Terlambat`, `Izin`, `Sakit`, `Alpha`).
- Ajukan izin atau sakit dengan pemilihan rentang tanggal kalender serta unggah bukti foto dari kamera maupun galeri.
- Terima pemberitahuan status persetujuan izin dan catatan presensi, serta kelola profil siswa dan mode simulasi waktu presentasi.

### Dashboard web

- Pantau ringkasan kehadiran harian, rata-rata jam masuk, persentase tepat waktu, kehadiran per kelas, dan notifikasi pop-up real-time saat siswa melakukan check-in.
- Operasikan kios QR Gate dinamis bertanda tangan HMAC dengan rotasi otomatis dan grafik trafik pemindaian per jam.
- Kelola riwayat absensi harian (`Hari Ini`, `Hadir`, `Tidak Hadir`, `Pengajuan Izin`) termasuk mode override absen manual.
- Lihat rekap presensi lintas rentang tanggal, ekspor data, serta kelola data siswa dan akun staf berdasarkan peran.
- Tinjau, setujui, atau tolak pengajuan izin dan sakit beserta lampiran bukti surat dokter/izin.
- Mendukung dwibahasa (Indonesia & Inggris) dan halaman masuk dengan pratinjau interaktif dashboard.

### Backend dan database (Supabase)

- PostgreSQL menyimpan data kelas, siswa, staf, konfigurasi gerbang (`gate`), absensi harian (`attendance`), log pemindaian (`scans`), dan pengajuan izin (`leaves`) dengan Row Level Security (RLS).
- Fungsi RPC `submit_scan` memverifikasi tanda tangan HMAC QR, masa berlaku token, status akun siswa, serta menentukan status `Punctual` atau `Late Check-in` di sisi server.
- Edge Function `mint-gate-qr` menerbitkan payload QR bertanda tangan untuk kios gerbang, dan `admin-manage-user` mengelola pembuatan/impor akun siswa serta staf secara aman.
- Penjadwal `pg_cron` (`mark_alpha`) menandai siswa tanpa presensi/izin melewati batas waktu menjadi `Alpha` secara otomatis.
- Supabase Storage menyimpan lampiran bukti izin/sakit pada bucket privat `leave-attachments`.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Aplikasi mobile | React Native, Expo, Expo Router, NativeWind, Expo Camera, Expo Image Picker |
| Dashboard web | React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI / shadcn/ui, Recharts, Motion |
| Backend & Auth | Supabase Auth, Supabase Realtime, Edge Functions (Deno) |
| Database & Storage | PostgreSQL (RLS, RPC, `pg_cron`), Supabase Storage |

## Class diagram aplikasi mobile

Diagram berikut menunjukkan alur layar Expo Router, state `AttendanceContext`, layanan Supabase, engine presensi, dan model data utama pada aplikasi mobile.

```mermaid
classDiagram
    direction LR

    class RootLayout {
        +RootNavigator()
        +AppLaunchSplash()
    }
    class TabsLayout {
        +FloatingPillTabBar()
    }
    class LoginScreen {
        +handleLogin()
        +handleResetPassword()
    }
    class HomeScreen {
        +Beranda()
    }
    class CalendarScreen {
        +Kalender()
    }
    class HistoryScreen {
        +Riwayat()
    }
    class ProfileScreen {
        +Profil()
    }
    class ScannerScreen {
        +handleBarcodeScanned()
    }
    class LeaveRequestScreen {
        +pickFromCamera()
        +pickFromGallery()
        +submitLeave()
    }
    class NotificationsScreen {
        +markNotificationRead()
    }

    class AttendanceContext {
        +user UserProfile
        +policy GateRuntimePolicy
        +records AttendanceRecord[]
        +leaves LeaveRequest[]
        +notifications NotificationItem[]
        +login(email, password)
        +logout()
        +sendPasswordReset(email)
        +refreshData()
        +scanQrAttendance(rawQr)
        +submitLeaveRequest(input)
        +markNotificationRead(id)
        +setDemoNow(date)
    }

    class StudentService {
        +signInStudent(email, password)
        +restoreStudentSession()
        +signOutStudent()
        +sendStudentPasswordReset(email)
        +fetchStudentPortalData(authUserId, studentId)
        +submitQrScanRpc(parsed)
        +uploadLeaveAttachment(authUserId, uri, fileName)
        +insertStudentLeave(input)
    }

    class AttendanceEngine {
        +parseQrPayload(rawQr, now)
        +determineCheckInStatus(now, policy)
        +computeAttendanceSummary(records)
        +evaluateAlphaRecords(records, policy)
        +applyLeaveToRecords(records, leaves)
    }

    class SupabaseClient {
        +auth
        +from(table)
        +rpc(fn, args)
        +storage
        +channel(topic)
    }

    class UserProfile
    class GateRuntimePolicy
    class AttendanceRecord
    class LeaveRequest
    class NotificationItem
    class ParsedQrPayload
    class AttendanceSummary

    RootLayout --> LoginScreen : auth redirect
    RootLayout --> TabsLayout : authenticated flow
    RootLayout --> ScannerScreen : modal route
    RootLayout --> LeaveRequestScreen : modal route
    RootLayout --> NotificationsScreen : modal route

    TabsLayout --> HomeScreen : tab Beranda
    TabsLayout --> CalendarScreen : tab Kalender
    TabsLayout --> HistoryScreen : tab Riwayat
    TabsLayout --> ProfileScreen : tab Profil
    TabsLayout --> ScannerScreen : tombol QR tengah

    LoginScreen --> AttendanceContext : login / reset
    HomeScreen --> AttendanceContext : status & ringkasan
    CalendarScreen --> AttendanceContext : kalender & detail
    HistoryScreen --> AttendanceContext : daftar riwayat
    ProfileScreen --> AttendanceContext : profil & demo clock
    ScannerScreen --> AttendanceContext : scanQrAttendance
    LeaveRequestScreen --> AttendanceContext : submitLeaveRequest
    NotificationsScreen --> AttendanceContext : notifikasi

    AttendanceContext --> StudentService : panggil API
    AttendanceContext --> AttendanceEngine : validasi & hitung status
    AttendanceContext --> SupabaseClient : realtime subscription
    StudentService --> SupabaseClient : query, RPC, storage

    StudentService ..> UserProfile : profile
    StudentService ..> GateRuntimePolicy : policy
    StudentService ..> AttendanceRecord : records
    StudentService ..> LeaveRequest : leaves
    AttendanceEngine ..> ParsedQrPayload : hasil parse QR
    AttendanceEngine ..> AttendanceSummary : ringkasan bulanan
    AttendanceContext o-- NotificationItem : notifikasi
```

## Struktur proyek

```text
src/                    Dashboard web React + Vite (halaman, komponen, layanan, konteks)
mobile/                 Aplikasi mobile Expo / React Native (Android, iOS, dan Web)
supabase/migrations/    Migrasi skema PostgreSQL, RLS, RPC, dan pg_cron
supabase/functions/     Supabase Edge Functions (mint-gate-qr, admin-manage-user)
supabase/               Script seed data kelas, siswa, dan absensi
scripts/                Script provisioning akun Auth Supabase
tests/                  Tes unit backend, mapper, i18n, dan layanan web
```

## Menjalankan secara lokal

### 1. Siapkan database dan Edge Functions Supabase

Buat proyek Supabase baru, lalu jalankan berkas migrasi di [`supabase/migrations/`](supabase/migrations/) secara berurutan (`001_init.sql` sampai `005_gender_avatars.sql`; `006_demo_clock.sql` bersifat opsional untuk demo). Untuk lingkungan pengembangan baru, isi data awal kelas dan siswa menggunakan [`supabase/seed.sql`](supabase/seed.sql), lalu siapkan akun Auth siswa & staf dengan [`scripts/provision-auth-users.mjs`](scripts/provision-auth-users.mjs):

```bash
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
PROVISION_DEFAULT_PASSWORD=<password-awal> \
node scripts/provision-auth-users.mjs
```

Deploy Edge Functions (`mint-gate-qr` dan `admin-manage-user`) melalui Supabase CLI agar fitur QR dinamis kios gerbang dan manajemen pengguna admin aktif.

### 2. Jalankan dashboard web

Gunakan Node.js dan npm. Salin [`.env.example`](.env.example) menjadi `.env.local`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`:

```bash
npm install
npm run dev
```

Dashboard pengembangan berjalan di `http://localhost:5173`. Untuk menjalankan hasil build produksi secara lokal:

```bash
npm run build
npm run preview
```

Pratinjau produksi berjalan di `http://localhost:4173`.

### 3. Jalankan aplikasi mobile (Web, Android, & iOS)

Salin [`mobile/.env.example`](mobile/.env.example) menjadi `mobile/.env`, lalu isi `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY`:

```bash
cd mobile
npm install

# Jalankan di browser (Expo Web)
npm run web

# Jalankan di perangkat/emulator Android atau iOS
npm run android
npm run ios
```

Untuk build APK rilis Android secara mandiri:

```bash
cd mobile/android
./gradlew assembleRelease
```

Berkas APK rilis akan dihasilkan di `mobile/android/app/build/outputs/apk/release/app-release.apk`.

## Pemeriksaan proyek

```bash
# Tes unit backend, mapper, layanan, dan i18n web
npm test

# Pemeriksaan tipe TypeScript dan build produksi web
npm run build

# Tes unit engine presensi dan mapper aplikasi mobile
cd mobile
npm test

# Pemeriksaan tipe TypeScript aplikasi mobile
npx tsc --noEmit
```

## Migrasi dan keamanan

- [`BACKEND_DATABASE_PLAN.md`](BACKEND_DATABASE_PLAN.md), [`PRODUCT.md`](PRODUCT.md), dan [`DESIGN.md`](DESIGN.md) memuat rincian arsitektur backend, alur produk, serta panduan desain antarmuka.
- Jangan mengimpor ulang `001_init.sql` atau `seed.sql` ke database produksi yang sudah berisi data aktif, dan jangan menjalankan migrasi yang sudah pernah diterapkan.
- Jangan menyimpan `.env.local`, `mobile/.env`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `signing_secret` gerbang, atau keystore rilis ke dalam repository Git.
