# LKPD PROJECT PEMBUATAN PERANGKAT LUNAK
**Berbasis Project-Based Learning (PjBL) dan SDLC**

---

## IDENTITAS PROJECT

| Identitas | Keterangan |
| :--- | :--- |
| **Nama Kelompok** | HelloSense |
| **Kelas** | XI PPLG 1 |
| **Anggota 1** | William Hakeem Atallah |
| **Anggota 2** | Azzam Naufal Fadillah |
| **Anggota 3** | *(Isi jika ada, atau kosongkan `-`)* |
| **Nama Proyek** | HelloSense |
| **Tema Proyek** | QR Absensi |
| **Repository** | https://github.com/Waibern/Hellosense |
| **Link Aplikasi** | *(Isi URL deploy Vercel/Netlify/Expo setelah deployment)* |

---

## PROJECT 1 — SYSTEM DESIGN

### WS-01 Use Case Diagram

**Actor & Peran:**
1. **Admin / Guru / Koordinator (Web Dashboard):** Login staff, mengelola data siswa & kelas, mengatur jadwal bel & batas Alpha (`12:00`), mengontrol status QR gerbang (`Main Gate QR A1`), memantau absensi & log scan real-time, menyetujui/menolak pengajuan izin (`Leave Requests`), serta mengekspor rekap presensi CSV.
2. **Siswa (Aplikasi Mobile Android/iOS):** Login akun siswa, memindai QR dinamis di gerbang sekolah, melihat status presensi hari ini & riwayat kalender bulanan, membaca panduan/artikel tata tertib, serta mengajukan formulir Izin / Sakit beserta lampiran bukti.
3. **Sistem / Gerbang QR (`Main Gate QR A1` & `Supabase`):** Menghasilkan QR Code dinamis 5 detik, memverifikasi masa berlaku & signature QR, menghitung status (`Punctual` / `Late Check-in`), menolak scan ilegal (`Expired QR`, `Suspended`, `Approved Leave`), serta menandai siswa tanpa presensi sebagai `Alpha` setelah melewati batas `12:00`.

```mermaid
flowchart LR
    Admin["Actor: Admin / Guru (Web)"]
    Siswa["Actor: Siswa (Mobile App)"]
    Sistem["Actor: Sistem QR & Cron"]

    subgraph HS["Sistem Absensi QR HelloSense"]
        UC1(["Login Staff & Kelola Akun Staff"])
        UC2(["Kelola Data Siswa, Kelas & Password Mobile"])
        UC3(["Konfigurasi Gerbang QR & Jadwal Bel / Alpha"])
        UC4(["Tampilkan QR Dinamis 5 Detik (Kiosk Gate)"])
        UC5(["Monitor Kehadiran, Log Scan & Rekap CSV"])
        UC6(["Approve / Decline Pengajuan Izin & Sakit"])
        UC7(["Login Siswa (Mobile)"])
        UC8(["Scan QR Code Masuk di Gerbang"])
        UC9(["Lihat Riwayat, Kalender & Notifikasi"])
        UC10(["Ajukan Izin / Sakit + Lampiran Bukti"])
        UC11(["Validasi QR Dinamis & Anti Double-Scan"])
        UC12(["Auto-Mark Alpha Setelah Batas 12:00"])
    end

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6

    Siswa --> UC7
    Siswa --> UC8
    Siswa --> UC9
    Siswa --> UC10

    UC4 --> UC11
    UC8 --> UC11
    Sistem --> UC11
    Sistem --> UC12
```

---

### WS-02 Database Design / ERD

Database dirancang menggunakan **PostgreSQL (Supabase)** dengan **6 tabel utama**:

| No | Entitas | Deskripsi |
| :--- | :--- | :--- |
| 1 | **`staff`** | Menyimpan data operator dashboard (Admin, Coordinator, Homeroom Teacher, Gate Officer), role, kelas wali, dan relasi ke `auth.users`. |
| 2 | **`students`** | Menyimpan profil siswa (`student_code`, nama, email, kelas/homeroom), kontak orang tua/wali, status akun (`Active`/`Suspended`/`Graduated`), dan link login mobile (`auth_user_id`). |
| 3 | **`gate`** | Menyimpan konfigurasi 1 gerbang sekolah (`Main Gate QR A1` / `MAIN-A1`), status aktif (`Online`/`Offline`), interval refresh QR (`5s`), jadwal bel (`07:00`), batas Alpha (`12:00`), zona waktu, dan `signing_secret`. |
| 4 | **`scans`** | Log audit seluruh percobaan scan QR di gerbang, baik yang berhasil (`Granted`) maupun ditolak (`Denied - Expired QR`, `Denied - Suspended Account`, `Denied - Unknown Student`, `Denied - On Approved Leave`). |
| 5 | **`attendance`** | Menyimpan rekap kehadiran harian (1 baris per siswa per tanggal): status kehadiran (`Punctual`, `Late Check-in`, `Excused`, `Sick Leave`, `Alpha`, `Awaiting QR`), waktu check-in, catatan, dan status persetujuan rekap. |
| 6 | **`leaves`** | Menyimpan pengajuan izin & sakit siswa (`Sick Leave`, `Excused Leave`, `School Activity`, `Half-Day Pass`), rentang tanggal, alasan, lampiran bukti, dan status persetujuan (`Pending`/`Approved`/`Declined`). |

```mermaid
erDiagram
    staff ||--o{ attendance : "approves"
    staff ||--o{ leaves : "reviews"
    students ||--o{ scans : "performs"
    students ||--o{ attendance : "has_daily"
    students ||--o{ leaves : "submits"

    staff {
        uuid id PK
        uuid auth_user_id UK
        text name
        text email UK
        text role
        text homeroom_class
        text room
        int portrait_seed
        boolean is_active
    }

    students {
        uuid id PK
        uuid auth_user_id UK
        text student_code UK
        text name
        text email UK
        text class_group
        text homeroom
        text guardian_name
        text guardian_phone
        text account_status
    }

    gate {
        int id PK
        text station_code
        text name
        text zone
        text qr_mode
        int refresh_interval_sec
        text status
        int bell_start_min
        int bell_grace_min
        int alpha_cutoff_min
        text timezone
    }

    scans {
        uuid id PK
        uuid student_id FK
        text scanned_student_code
        text student_name
        text station_code
        text direction
        text scan_method
        text result
        timestamptz scanned_at
    }

    attendance {
        uuid id PK
        uuid student_id FK
        date attendance_date
        text presence
        text status
        timestamptz check_in_at
        text notes
        text recap_status
        uuid approved_by FK
    }

    leaves {
        uuid id PK
        uuid student_id FK
        text leave_type
        date start_date
        date end_date
        text date_range_label
        numeric days
        text reason
        text attachment_name
        text approval_status
        uuid reviewed_by FK
    }
```

---

### WS-03 Class Diagram

*(Model domain & tipe TypeScript pada `src/types/attendance.ts`, `mobile/src/types/attendance.ts`, dan `AttendanceContext.tsx`)*

| Class / Entity | Attribute | Method | Relasi |
| :--- | :--- | :--- | :--- |
| **`Student`** | `id`, `studentCode`, `name`, `homeroom`, `classGroup`, `email`, `guardianName`, `guardianPhone`, `accountStatus`, `presence`, `checkInTime`, `status` | `resolveStudentAttendanceStatus()`, `normalizeStudentsWithAlpha()`, `updateStudent()`, `setStudentPassword()` | Memiliki banyak `QrScanEvent`, `AttendanceRecord`, `LeaveRequest` |
| **`StaffMember`** | `id`, `name`, `email`, `role`, `portraitSeed` | `loginStaff()`, `logoutStaff()`, `addStaff()`, `removeStaff()` | Mereview `LeaveRequest` dan menyetujui `Recap` |
| **`QrStation`** | `id`, `name`, `zone`, `location`, `qrMode`, `refreshIntervalSec`, `status`, `scansToday`, `directionMode` | `buildStationQrPayload()`, `toggleStationStatus()`, `setStationQrMode()`, `setStationRefreshInterval()` | Menghasilkan `QrScanEvent` saat dipindai |
| **`BellSchedule`** | `startTimeMin`, `graceMinutes`, `alphaCutoffMin` | `updateBellSchedule()`, `formatBellCutoffLabel()`, `formatAlphaCutoffLabel()`, `determineCheckInStatus()` | Digunakan oleh `QrStation` & `AttendanceController` |
| **`QrScanEvent`** | `id`, `timeLabel`, `dateLabel`, `stationCode`, `studentId`, `studentCode`, `direction`, `scanMethod`, `result` | `simulateQrScan()`, `parseQrPayload()`, `scanQrAttendance()` | Berelasi ke `Student` (0..1) dan `QrStation` (1) |
| **`LeaveRequest`** | `id`, `studentId`, `leaveType`, `startDate`, `endDate`, `dateRange`, `days`, `reason`, `attachmentName`, `approvalStatus` | `addLeaveRequest()`, `submitLeaveRequest()`, `updateLeaveStatus()`, `applyLeaveToRecords()` | Dimiliki oleh `Student` (1) dan direview oleh `StaffMember` |

```mermaid
classDiagram
    class Student {
        +string id
        +string studentCode
        +string name
        +string classGroup
        +string email
        +string guardianName
        +string guardianPhone
        +StudentStatus accountStatus
        +PresenceState presence
        +AttendanceStatus status
        +resolveStatus() AttendanceStatus
    }

    class StaffMember {
        +string id
        +string name
        +string email
        +StaffRole role
        +loginStaff(email, password)
        +reviewLeave(leaveId, decision)
    }

    class QrStation {
        +string id
        +string name
        +string zone
        +string qrMode
        +number refreshIntervalSec
        +StationStatus status
        +number scansToday
        +buildQrPayload() string
        +toggleStatus() void
    }

    class BellSchedule {
        +number startTimeMin
        +number graceMinutes
        +number alphaCutoffMin
        +determineCheckInStatus(now) AttendanceStatus
    }

    class QrScanEvent {
        +string id
        +string stationCode
        +string studentId
        +string direction
        +string scanMethod
        +string result
        +string timeLabel
        +parseQrPayload(raw) ParsedQrPayload
    }

    class LeaveRequest {
        +string id
        +string studentId
        +string leaveType
        +string startDate
        +string endDate
        +number days
        +string reason
        +string approvalStatus
        +applyLeaveToRecords() void
    }

    Student "1" --> "0..*" QrScanEvent : scans
    Student "1" --> "0..*" LeaveRequest : submits
    QrStation "1" --> "0..*" QrScanEvent : logs
    StaffMember "1" --> "0..*" LeaveRequest : reviews
    QrStation "1" --> "1" BellSchedule : uses
```

#### Checklist Konsep OOP
*(Penyesuaian jujur sesuai implementasi TypeScript & React pada project)*
- [x] **Class** *(dimodelkan pada Class Diagram & interface/entity domain TypeScript)*
- [x] **Object** *(instance objek `Student`, `QrStation`, `QrScanEvent`, `LeaveRequest`, `StaffMember`)*
- [x] **Attribute** *(properti typed pada setiap model di `src/types/attendance.ts` & `mobile/src/types/attendance.ts`)*
- [x] **Method** *(fungsi/aksi pada `AttendanceContext`, `attendanceMetrics.ts`, dan `attendance-engine.ts`)*
- [ ] **Constructor** *(menggunakan factory function & React state hooks, bukan class constructor ES6)*
- [x] **Access Modifier** *(pembatasan akses via module scope private helpers & Supabase RLS policy)*
- [x] **Encapsulation** *(state dan mutasi data dibungkus di dalam `AttendanceProvider` / `useAttendance()`)*
- [x] **Inheritance** *(pewarisan tipe UI di TypeScript, misal `ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>`)*
- [x] **Interface** *(kontrak `Student`, `QrStation`, `QrScanEvent`, `LeaveRequest`, `BellSchedule`, `StaffMember`, `AttendanceContextValue`)*
- [ ] **Polymorphism** *(komponen menggunakan `cva` variants & union types daripada method overriding berbasis class)*

---

## PROJECT 2 — DEVELOPMENT

### WS-04 Coding Plan

#### Technology Stack

| Komponen | Teknologi |
| :--- | :--- |
| **Programming Language** | TypeScript (`~5.8.3` Web, `~6.0.3` Mobile), SQL (PostgreSQL / PL/pgSQL) |
| **Framework / Library** | **Web:** React 19, Vite 6, Tailwind CSS v4, shadcn/ui (Radix UI), Motion, Recharts, Lucide React, `qrcode.react`, Sonner<br>**Mobile:** React Native `0.88.1`, Expo `~58`, Expo Router, NativeWind v4, `expo-camera`, `expo-haptics`, `expo-image-picker`, React Native Reanimated |
| **Database** | PostgreSQL via Supabase (`supabase/migrations/001_init.sql` + `seed.sql`), plus persistence lokal sementara (`localStorage` di Web & `AsyncStorage` di Mobile) |
| **IDE / Editor** | Visual Studio Code / T3 Code + Xcode / Android Emulator |
| **Version Control** | Git & GitHub (`https://github.com/Waibern/Hellosense`) |
| **Hosting / Server** | Supabase (Database, Auth, Realtime, RPC) + Web SPA (Vite Static Hosting / Vercel) + Expo Go / EAS Build (Mobile) |
| **API / IoT** | Supabase RPC (`submit_scan`, `review_leave`, `mark_alpha`, `get_gate_status`) & Supabase Realtime; Kamera HP siswa sebagai pemindai QR dinamis 5 detik |

#### Dokumentasi Tools AI
*(Upload screenshot tampilan bantuan AI saat mengerjakan desain database, audit fitur, dan redesign UI shadcn + Apple Design)*

#### Struktur Project
```text
Hellosense/
├── src/                               # Aplikasi Web Dashboard (Admin & Guru)
│   ├── App.tsx                        # Root router + MotionConfig + Modals
│   ├── index.css                      # Token warna shadcn + Apple glass/press CSS
│   ├── types/attendance.ts            # Interface Student, QrStation, LeaveRequest, StaffMember
│   ├── context/AttendanceContext.tsx  # State management & aksi presensi Web
│   ├── data/seedData.ts               # Data awal siswa, kelas, gerbang, izin, staff
│   ├── lib/
│   │   ├── attendanceMetrics.ts       # Perhitungan Alpha, on-time rate, recap
│   │   └── utils.ts                   # Generator token QR & payload JSON
│   ├── pages/
│   │   ├── LoginPage.tsx              # Halaman login staff
│   │   ├── DashboardPage.tsx          # Ringkasan KPI, donut presence, live scan feed
│   │   ├── AttendancePage.tsx         # Log absensi harian & mode Roll-Call
│   │   ├── EmployeesPage.tsx          # Direktori siswa, import CSV, kelola kelas
│   │   ├── StationsPage.tsx           # Kontrol QR Gerbang Utama & Kiosk 5 detik
│   │   ├── AttendanceRecapPage.tsx    # Rekap siklus tanggal & export CSV
│   │   └── LeavesPage.tsx             # Halaman perizinan (Leave Requests)
│   └── components/
│       ├── layout/TopNav.tsx          # Navbar pill + bottom dock mobile web
│       ├── charts/                    # AvgCheckInChart, OnTimeSparkline, AttendanceInsightCard
│       ├── students/                  # CohortPresenceCard, RosterSpotlightCard, RosterStatusCard
│       ├── modals/                    # Kiosk QR, Scan Simulator, Detail Siswa, Izin, Settings
│       └── ui/                        # Komponen shadcn/ui (Button, Card, Field, Alert, Empty, dll.)
│
├── mobile/                            # Aplikasi Mobile Siswa (React Native / Expo)
│   └── src/
│       ├── app/
│       │   ├── _layout.tsx            # Root Expo Router + Auth guard
│       │   ├── (auth)/login.tsx       # Login siswa & carousel fitur
│       │   ├── (tabs)/                # Home, Riwayat, Kalender, Profil (+ FloatingPillTabBar)
│       │   ├── scanner.tsx            # Kamera scan QR gerbang + simulator
│       │   ├── izin-sakit.tsx         # Form pengajuan Izin / Sakit + upload bukti
│       │   ├── pemberitahuan.tsx      # Notifikasi status presensi & izin
│       │   └── artikel/               # Panduan & informasi tata tertib sekolah
│       ├── context/AttendanceContext.tsx
│       ├── lib/
│       │   ├── attendance-engine.ts   # Parser QR, penentu Hadir/Terlambat, evaluator Alpha
│       │   └── __tests__/attendance-engine.test.ts
│       └── types/attendance.ts
│
└── supabase/                          # Skema Database & Backend SQL
    ├── migrations/001_init.sql        # 6 tabel, RLS, View today_attendance, RPC, Realtime
    └── seed.sql                       # Data seed awal untuk Supabase
```

#### Development (Screenshot IDE)
- **Screenshot IDE Aplikasi Website:** *(Ambil screenshot VS Code / editor saat membuka `src/pages/LeavesPage.tsx` atau `src/App.tsx`)*
- **Screenshot IDE Aplikasi Android/Mobile:** *(Ambil screenshot VS Code / emulator saat membuka `mobile/src/app/scanner.tsx` & Expo)*
- **Screenshot IDE Aplikasi Desktop:** *(Tidak ada — proyek berbasis Web + Mobile)*

---

### WS-05 UI/UX
*(Jalankan `npm run dev` untuk Web dan `cd mobile && npx expo start` untuk Mobile lalu ambil screenshot masing-masing halaman di bawah ini)*

#### Website Apps
- **Login:** Screenshot `LoginPage.tsx` (split layout dengan branding HelloSense + preview iPad)
- **Dashboard:** Screenshot `DashboardPage.tsx` (KPI rata-rata check-in, donut kehadiran, live scan feed)
- **Data / Form:** Screenshot `EmployeesPage.tsx` / `LeavesPage.tsx` / modal `AddEmployeeModal` & `AddLeaveModal`
- **Detail:** Screenshot `EmployeeDetailModal.tsx` (tab Overview, Account, Logs, Leave)
- **Laporan:** Screenshot `AttendanceRecapPage.tsx` (rekap rentang tanggal & tombol Export CSV)

#### Android Apps
- **Login:** Screenshot `mobile/src/app/(auth)/login.tsx`
- **Dashboard:** Screenshot `mobile/src/app/(tabs)/index.tsx`
- **Data / Form:** Screenshot `mobile/src/app/scanner.tsx` & `mobile/src/app/izin-sakit.tsx`
- **Detail:** Screenshot `mobile/src/app/(tabs)/kalender.tsx` & `mobile/src/app/artikel/[id].tsx`
- **Laporan:** Screenshot `mobile/src/app/(tabs)/riwayat.tsx` & `mobile/src/app/(tabs)/profil.tsx`

#### Desktop Apps
- *Tidak ada (aplikasi difokuskan pada Website Dashboard & Mobile Android/iOS).*

---

## PROJECT 6 — TESTING

### WS-13 Test Case

> **Catatan Bukti Eksekusi:** `TC-01` s/d `TC-07` telah dijalankan dan terverifikasi otomatis (`mobile npm test`, `mobile tsc --noEmit`, dan `npm run build`). `TC-08` s/d `TC-10` adalah skenario uji manual UI/Kamera/Supabase untuk dilakukan saat demo.

| ID | Fitur | Input | Expected | Actual | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Validasi QR Dinamis & Kedaluwarsa (`parseQrPayload`) | JSON QR `app: "hiresense"` aktif, expired (`expires_at` lewat), `station_id` tidak dikenal, QR statis dengan `requireDynamic: true`, dan teks acak | QR aktif valid (`Main Gate QR A1`); QR expired, station ilegal, static saat dynamic, dan teks acak ditolak (`valid: false`) | Sesuai expected (`attendance-engine.test.ts` lulus) | **PASS** |
| **TC-02** | Penentuan Hadir vs Terlambat (`determineCheckInStatus`) | Waktu scan `06:55` dan `07:12` terhadap batas bel `07:00` | `06:55` menghasilkan `'hadir'`, `07:12` menghasilkan `'terlambat'` | Sesuai expected (`attendance-engine.test.ts` lulus) | **PASS** |
| **TC-03** | Evaluasi Alpha Otomatis (`evaluateAlphaRecords`) | Hari kerja tanpa presensi pada `09:30` (sebelum batas `12:00`) dan `12:30` (sesudah batas `12:00`) | Hari lampau ditandai `'alpha'`; hari ini sebelum `12:00` belum ditandai Alpha, setelah `12:00` ditandai `'alpha'` | Sesuai expected (`attendance-engine.test.ts` lulus) | **PASS** |
| **TC-04** | Sinkronisasi Izin/Sakit vs Alpha (`applyLeaveToRecords`) | Pengajuan status `Menunggu` vs `Disetujui` pada rentang `2026-12-04` s/d `2026-12-07` | Status `Menunggu` hanya menunda Alpha; status `Disetujui` menimpa `'alpha'` menjadi `'sakit'` (weekend dilewati) | Sesuai expected (`attendance-engine.test.ts` lulus) | **PASS** |
| **TC-05** | Adapter Mapping Supabase (`toSupabaseLeaveType`, dll.) | Input tipe/status Mobile (`izin`, `sakit`, `Pending`, `Approved`, `Punctual`, `Awaiting QR`) | Terkonversi akurat ke enum Web/Supabase dan sebaliknya | Sesuai expected (`attendance-engine.test.ts` lulus) | **PASS** |
| **TC-06** | Kompilasi TypeScript & Build Production Web | Jalankan `npm run build` (`tsc -b && vite build`) | Zero TypeScript error dan bundle `dist/` berhasil terbentuk | `3027 modules transformed`, build sukses `1.76s` | **PASS** |
| **TC-07** | Typecheck TypeScript Aplikasi Mobile | Jalankan `cd mobile && npx tsc --noEmit` | Tidak ada error tipe TypeScript di seluruh screen & engine Mobile | Exit code `0`, zero error | **PASS** |
| **TC-08** | Login Staff & Anti Double-Scan (Web UI) | Login `admin@school.edu` (`hellosense123`), lalu scan QR siswa yang sudah `Check-In` hari ini | Masuk ke Dashboard; scan ke-2 ditolak dengan toast info tanpa menimpa jam masuk awal | *(Jalankan di browser & isi saat demo)* | **MANUAL** |
| **TC-09** | Scan Kamera HP & Kiosk QR 5 Detik | Tampilkan QR Kiosk di Web (`StationsPage`), scan dengan kamera HP di `scanner.tsx` | QR terbaca sebelum kedaluwarsa 5 detik dan modal sukses presensi muncul | *(Jalankan di Expo Go & isi saat demo)* | **MANUAL** |
| **TC-10** | Approval Perizinan (`LeavesPage`) & Export CSV | Klik **Approve** pada pengajuan `Pending` di `LeavesPage`, lalu klik **Export CSV** | Status berubah menjadi `Approved`, status siswa tersinkron, dan file `.csv` terunduh | *(Jalankan di browser & isi saat demo)* | **MANUAL** |

**Ringkasan Otomatis Terverifikasi:** Jumlah Test Case Otomatis: **7** | PASS: **7** | FAIL: **0** | Success Rate: **100%** *(+ 3 skenario uji manual UI/perangkat)*

---

### WS-14 Bug Report

| ID | Bug | Severity | Penyebab | Solusi | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | Scan QR kedua di hari yang sama menimpa status `Punctual` menjadi `Late Check-in` | **High** | `simulateQrScan` (Web) dan `submit_scan` (SQL) melakukan update status pada scan ulang tanpa mengecek apakah siswa sudah `Check-In` hari ini | Menambahkan penjaga anti double-scan di Web `AttendanceContext` dan RPC `submit_scan` agar menolak scan kedua jika sudah `Check-In` | **Resolved** |
| **BUG-02** | Pengajuan izin `Pending` langsung dianggap `Sick Leave`/`Excused` dan mengabaikan rentang tanggal | **High** | `resolveStudentAttendanceStatus` di `attendanceMetrics.ts` mencocokkan semua izin non-declined tanpa filter tanggal dan status `Approved` | Menambahkan `isLeaveCoveringDate()` dan menyamakan aturan: hanya `Approved` yang jadi `Sick Leave`/`Excused`, sedangkan `Pending` menunda Alpha (`Awaiting QR`) | **Resolved** |
| **BUG-03** | QR statis / payload tanpa signature bisa melewati verifikasi dynamic QR | **High** | `parseQrPayload` (Mobile) masih menerima format statis `HELLOSENSE|...` dan `submit_scan` hanya cek signature jika parameter tidak null | Menambahkan opsi `requireDynamic: true` di Mobile dan mewajibkan `expires_at + nonce + signature` pada `submit_scan` saat mode dinamis aktif | **Resolved** |
| **BUG-04** | Perbedaan panjang minimal password login Mobile (4 karakter) vs Web & Supabase (6 karakter) | **Med** | Validasi di `mobile/src/context/AttendanceContext.tsx` memakai `length < 4` | Menyeragamkan minimal password menjadi `6` karakter di Mobile agar kompatibel dengan Web & Supabase Auth | **Resolved** |
| **BUG-05** | Skema SQL belum mendukung status `Awaiting QR`, `alpha_cutoff_min`, `attachment_name`, dan enum role staff baru | **Med** | Pembaruan fitur di Web & Mobile menambahkan `Awaiting QR`, batas Alpha `12:00`, lampiran izin, dan 4 role staff | Menyelaraskan `supabase/migrations/001_init.sql` dan `supabase/seed.sql` agar cocok 1:1 dengan tipe Web & Mobile | **Resolved** |
| **BUG-06** | `stationCode` pada event scan Web tertulis `ST-A1` bukan `MAIN-A1` | **Low** | `simulateQrScan` menggunakan `station.id.toUpperCase()` padahal kode gerbang adalah `MAIN-A1` | Memetakan `st-a1` ke `MAIN-A1` secara konsisten di `AttendanceContext.tsx` | **Resolved** |
| **BUG-07** | Duplikasi tombol `Open Leave Requests` di accordion Dashboard & 2 unused import setelah redesign | **Low** | Target edit pada `DashboardPage.tsx` cocok di dua blok accordion dan refactor `EmployeeDetailModal`/`EmployeesPage` menyisakan import tak terpakai | Menghapus tombol duplikat dan import tidak terpakai hingga `npm run build` lulus 0 error | **Resolved** |
