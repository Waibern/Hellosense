import { formatDateKey, isWorkday } from '../lib/attendance-engine';
import type {
  ArticleItem,
  AttendanceRecord,
  LeaveRequest,
  NotificationItem,
  UserProfile,
} from '../types/attendance';

export const DEMO_USER: UserProfile = {
  id: 'std-1',
  name: 'Maria Moore',
  role: 'Siswa · Grade 12 · Science',
  department: 'Grade 12 · Science',
  email: 'maria.moore@school.edu',
  employeeCode: 'STD2026101',
  avatarInitials: 'MM',
  accountStatus: 'Active',
};

export function buildLiveGateQrPayload(ttlSeconds = 15): string {
  return JSON.stringify({
    app: 'hellosense',
    station_id: 'st-a1',
    station_code: 'MAIN-A1',
    location: 'Main Gate QR A1',
    token: `HS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    expires_at: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
  });
}

export const DEMO_QR_PRESETS = [
  {
    id: 'main-gate-live',
    label: 'Main Gate QR A1 (Live)',
    payload: 'HELLOSENSE|Main Gate QR A1|MAIN-A1',
    dynamicLive: true,
  },
  {
    id: 'expired-qr',
    label: 'Simulasi QR Kedaluwarsa',
    payload: JSON.stringify({
      app: 'hellosense',
      station_id: 'st-a1',
      station_code: 'MAIN-A1',
      token: 'HS-EXPIRED',
      expires_at: '2026-01-01T00:00:00.000Z',
    }),
  },
];

export const DEMO_ARTICLES: ArticleItem[] = [
  {
    id: 'art-1',
    title: 'Panduan Presensi QR Siswa & Aturan Alpha',
    summary:
      'Cara melakukan scan QR masuk di gerbang sekolah serta batas waktu pengajuan izin agar tidak tercatat Alpha.',
    content: [
      'Mulai semester ini, seluruh siswa menggunakan aplikasi HelloSense untuk mencatat kehadiran harian melalui QR Code dinamis di gerbang sekolah (Main Gate QR A1).',
      'Pastikan kamu melakukan Scan QR Masuk sebelum bel masuk pukul 07:00 WIB agar tercatat tepat waktu. Scan setelah bel masuk akan tercatat sebagai Terlambat.',
      'Jika berhalangan hadir karena keperluan mendesak atau sakit, segera ajukan menu Izin & Sakit sebelum batas pukul 12:00 WIB agar pengajuan dapat ditinjau wali kelas dan tidak tercatat sebagai Alpha.',
    ],
    author: 'Tim Kesiswaan',
    dateLabel: '01 Des 2026',
    category: 'Tata Tertib',
    accentColor: '#2563EB',
    readMinutes: 3,
  },
  {
    id: 'art-2',
    title: 'Tips Disiplin Pagi & Siap Belajar di Kelas',
    summary:
      'Kebiasaan sederhana agar selalu tiba tepat waktu sebelum bel masuk pukul 07:00 WIB berbunyi.',
    content: [
      'Menyiapkan seragam, buku pelajaran, dan tas pada malam sebelumnya membantu mengurangi keterlambatan di pagi hari.',
      'Gunakan fitur Kalender pada HelloSense untuk memantau riwayat kehadiran bulananmu bersama wali kelas.',
      'Cek menu Pemberitahuan secara rutin untuk mengetahui status persetujuan Izin atau Sakit dari wali kelas.',
    ],
    author: 'Wali Kelas 12·Sci',
    dateLabel: '28 Nov 2026',
    category: 'Tips Siswa',
    accentColor: '#0284C7',
    readMinutes: 4,
  },
  {
    id: 'art-3',
    title: 'Keamanan QR Dinamis 5 Detik di Gerbang Sekolah',
    summary:
      'Mengapa screenshot QR tidak bisa dipakai dan bagaimana sistem memverifikasi kehadiran siswa secara real-time.',
    content: [
      'Layar gerbang Main Gate QR A1 memperbarui token QR setiap beberapa detik dengan batas waktu kedaluwarsa otomatis.',
      'Pastikan kamu memindai langsung QR Code yang tampil di monitor gerbang agar status kehadiran langsung terverifikasi di dashboard guru.',
    ],
    author: 'Tim IT Sekolah',
    dateLabel: '20 Nov 2026',
    category: 'Info Sistem',
    accentColor: '#1D4ED8',
    readMinutes: 2,
  },
];

/** Build realistic attendance records for past workdays of the current month matching Maria Moore on Dashboard. */
export function buildInitialSeedData(now: Date = new Date()): {
  records: AttendanceRecord[];
  leaves: LeaveRequest[];
  notifications: NotificationItem[];
} {
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDay = now.getDate();

  const pastWorkdays: string[] = [];
  for (let d = 1; d < todayDay; d++) {
    const key = formatDateKey(new Date(year, month, d));
    if (isWorkday(key)) {
      pastWorkdays.push(key);
    }
  }

  const records: AttendanceRecord[] = [];
  const leaves: LeaveRequest[] = [];

  pastWorkdays.forEach((dateKey, idx) => {
    // Match Dashboard Maria Moore: punctual most days, 2 late arrivals this month, 0 leaves
    const isLateDay = idx === pastWorkdays.length - 1 || (idx === 1 && pastWorkdays.length >= 4);
    if (isLateDay) {
      records.push({
        date: dateKey,
        status: 'terlambat',
        checkInTime: '07:12 WIB',
        qrLocation: 'Main Gate QR A1',
        qrCodeValue: 'MAIN-A1',
        note: 'Terlambat 12 menit · Main Gate QR A1',
      });
    } else {
      records.push({
        date: dateKey,
        status: 'hadir',
        checkInTime: '06:45 WIB',
        qrLocation: 'Main Gate QR A1',
        qrCodeValue: 'MAIN-A1',
        note: 'Presensi QR tercatat tepat waktu',
      });
    }
  });

  records.sort((a, b) => b.date.localeCompare(a.date));

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      title: 'Jangan Lupa Scan QR Masuk',
      subtitle: 'Bel masuk tepat waktu 07:00 WIB • Batas Alpha 12:00 WIB',
      dateLabel: 'Hari ini',
      type: 'info',
      read: false,
    },
    {
      id: 'notif-2',
      title: 'Jadwal Kegiatan Sekolah',
      subtitle: 'Wali Kelas 12·Sci • Pengumuman jadwal ujian & presensi gerbang',
      dateLabel: '03 Des 2026',
      type: 'info',
      read: true,
    },
    {
      id: 'notif-3',
      title: 'Selamat Datang di HelloSense',
      subtitle: 'Sistem presensi QR aktif untuk seluruh siswa di Main Gate QR A1',
      dateLabel: '01 Des 2026',
      type: 'success',
      read: true,
    },
  ];

  return { records, leaves, notifications };
}
