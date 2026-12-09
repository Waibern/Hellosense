import type {
  AttendanceStatus,
  PresenceState,
  StaffRole,
  StationStatus,
  StudentStatus,
  UserGender,
} from '../types/attendance.ts';

export type AppLanguage = 'en' | 'id';

export const LANGUAGE_STORAGE_KEY = 'hellosense_language_v1';

export function getStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function persistLanguage(language: AppLanguage): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage access errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
  }
}

export function tr(language: AppLanguage, en: string, id: string): string {
  return language === 'id' ? id : en;
}

const PRESENCE_ID: Record<PresenceState, string> = {
  'Check-In': 'Hadir',
  Absent: 'Tidak Hadir',
};

const ATTENDANCE_STATUS_ID: Record<AttendanceStatus, string> = {
  Punctual: 'Tepat Waktu',
  'Late Check-in': 'Terlambat',
  Excused: 'Izin',
  'Sick Leave': 'Sakit',
  Alpha: 'Alpha',
  'Awaiting QR': 'Menunggu QR',
};

const STUDENT_STATUS_ID: Record<StudentStatus, string> = {
  Active: 'Aktif',
  Suspended: 'Ditangguhkan',
  Graduated: 'Lulus',
};

const STATION_STATUS_ID: Record<StationStatus, string> = {
  Online: 'Online',
  Degraded: 'Terganggu',
  Offline: 'Offline',
};

const STAFF_ROLE_ID: Record<StaffRole, string> = {
  Admin: 'Admin',
  Coordinator: 'Koordinator',
  'Homeroom Teacher': 'Wali Kelas',
  'Gate Officer': 'Petugas Gerbang',
};

const GENDER_ID: Record<UserGender, string> = {
  Male: 'Laki-laki',
  Female: 'Perempuan',
};

export function formatPresenceLabel(language: AppLanguage, presence: PresenceState): string {
  return language === 'id' ? PRESENCE_ID[presence] ?? presence : presence;
}

export function formatAttendanceStatusLabel(
  language: AppLanguage,
  status: AttendanceStatus
): string {
  return language === 'id' ? ATTENDANCE_STATUS_ID[status] ?? status : status;
}

export function formatStudentStatusLabel(language: AppLanguage, status: StudentStatus): string {
  return language === 'id' ? STUDENT_STATUS_ID[status] ?? status : status;
}

export function formatStationStatusLabel(language: AppLanguage, status: StationStatus): string {
  return language === 'id' ? STATION_STATUS_ID[status] ?? status : status;
}

export function formatStaffRoleLabel(language: AppLanguage, role: StaffRole): string {
  return language === 'id' ? STAFF_ROLE_ID[role] ?? role : role;
}

export function formatGenderLabel(language: AppLanguage, gender: UserGender): string {
  return language === 'id' ? GENDER_ID[gender] ?? gender : gender;
}
