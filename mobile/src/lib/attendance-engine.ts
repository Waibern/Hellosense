import type {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSummary,
  LeaveRequest,
  ParsedQrPayload,
  ShiftPolicy,
} from '../types/attendance';

export const DEFAULT_SHIFT_POLICY: ShiftPolicy = {
  startTime: '06:30',
  onTimeLimit: '07:00',
  alphaCutoff: '12:00',
  endTime: '15:00',
};

const DAYS_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  "Jum'at",
  'Sabtu',
];

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** Format a Date into YYYY-MM-DD using local calendar fields. */
export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse a YYYY-MM-DD string into a local Date at midnight. */
export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

/** Format a date key or Date to Indonesian readable format, e.g. "Jum'at 07 Desember 2026". */
export function formatIndonesianDate(
  input: Date | string,
  includeComma = false
): string {
  const date = typeof input === 'string' ? parseDateKey(input) : input;
  const dayName = DAYS_ID[date.getDay()];
  const dayNum = String(date.getDate()).padStart(2, '0');
  const monthName = MONTHS_ID[date.getMonth()];
  const year = date.getFullYear();
  return `${dayName}${includeComma ? ',' : ''} ${dayNum} ${monthName} ${year}`;
}

/** Format month and year, e.g. "Desember 2026". */
export function formatMonthYear(year: number, monthZeroIndexed: number): string {
  return `${MONTHS_ID[monthZeroIndexed]} ${year}`;
}

/** Format current clock in HH:mm WIB. */
export function formatWibTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

/** Convert "HH:MM" to total minutes from midnight. */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Check whether a YYYY-MM-DD date falls on Monday–Friday and is not a listed holiday. */
export function isWorkday(dateKey: string, holidays: string[] = []): boolean {
  if (holidays.includes(dateKey)) return false;
  const day = parseDateKey(dateKey).getDay();
  return day >= 1 && day <= 5;
}

const STATION_NAME_MAP: Record<string, string> = {
  'st-a1': 'Main Gate QR A1',
  'main-a1': 'Main Gate QR A1',
};

/** Validate and extract location info from a scanned HelloSense / HireSense QR code. */
export function parseQrPayload(
  raw: string,
  now: Date = new Date(),
  options: { requireDynamic?: boolean } = {}
): ParsedQrPayload {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      location: '',
      code: '',
      error: 'QR Code kosong atau tidak terbaca.',
    };
  }

  // Format: HELLOSENSE|Lokasi Gerbang|KODE (static poster fallback only)
  if (trimmed.toUpperCase().startsWith('HELLOSENSE|')) {
    if (options.requireDynamic) {
      return {
        valid: false,
        location: '',
        code: '',
        error: 'Gate menggunakan QR dinamis. Pindai QR terbaru di layar gerbang.',
      };
    }
    const parts = trimmed.split('|');
    const location = parts[1]?.trim() || 'Main Gate QR A1';
    const code = parts[2]?.trim() || 'MAIN-A1';
    return { valid: true, location, code, stationId: 'st-a1' };
  }

  // Format JSON from Web Gate Display (`hellosense` / `hiresense`)
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as {
        app?: string;
        location?: string;
        code?: string;
        station_id?: string;
        station_code?: string;
        token?: string;
        expires_at?: string;
        sig?: string;
      };
      const appTag = obj.app?.toLowerCase();
      if (appTag === 'hellosense' || appTag === 'hiresense') {
        if (options.requireDynamic && !obj.expires_at) {
          return {
            valid: false,
            location: '',
            code: '',
            error: 'QR Code tidak memiliki masa berlaku dinamis.',
          };
        }
        if (options.requireDynamic && (!obj.sig || !obj.sig.trim())) {
          return {
            valid: false,
            location: '',
            code: '',
            error: 'QR Code dinamis tidak memiliki tanda tangan keamanan.',
          };
        }
        if (obj.expires_at) {
          const expiresMs = Date.parse(obj.expires_at);
          if (Number.isNaN(expiresMs) || expiresMs < now.getTime()) {
            return {
              valid: false,
              location: '',
              code: '',
              error:
                'QR Code gerbang sudah kedaluwarsa. Pindai QR terbaru di layar.',
            };
          }
        }

        const stationKey = (obj.station_id || obj.station_code || '').toLowerCase();
        if (stationKey && !STATION_NAME_MAP[stationKey]) {
          return {
            valid: false,
            location: '',
            code: '',
            error: 'Station QR ini tidak terdaftar pada Main Gate sekolah.',
          };
        }

        const location =
          obj.location ||
          STATION_NAME_MAP[stationKey] ||
          'Main Gate QR A1';
        const code = obj.token || obj.code || obj.station_code || 'MAIN-A1';
        return {
          valid: true,
          location,
          code,
          stationId: obj.station_id || 'st-a1',
          expiresAt: obj.expires_at,
          sig: obj.sig,
        };
      }

      return {
        valid: false,
        location: '',
        code: '',
        error: 'QR Code JSON ini bukan milik sistem HelloSense.',
      };
    } catch {
      return {
        valid: false,
        location: '',
        code: '',
        error: 'Format QR JSON tidak dikenali oleh HelloSense.',
      };
    }
  }

  return {
    valid: false,
    location: '',
    code: '',
    error: 'QR Code ini bukan titik presensi HelloSense yang valid.',
  };
}

/** Determine whether a check-in at `now` is Hadir (on-time) or Terlambat (late). */
export function determineCheckInStatus(
  now: Date,
  policy: ShiftPolicy = DEFAULT_SHIFT_POLICY
): AttendanceStatus {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const limitMinutes = timeToMinutes(policy.onTimeLimit);
  return nowMinutes <= limitMinutes ? 'hadir' : 'terlambat';
}

/**
 * Evaluate missed workdays in the current month up to `todayKey` and mark them as `alpha`
 * if there is no existing record, no active non-declined leave covering that date,
 * and (for today) `now` is past `policy.alphaCutoff`.
 */
export function evaluateAlphaRecords(
  existingRecords: AttendanceRecord[],
  now: Date,
  policy: ShiftPolicy = DEFAULT_SHIFT_POLICY,
  holidays: string[] = [],
  forceCutoffForToday = false,
  leaves: LeaveRequest[] = []
): { records: AttendanceRecord[]; newlyMarkedAlphaDates: string[] } {
  const byDate = new Map<string, AttendanceRecord>();
  for (const rec of existingRecords) {
    byDate.set(rec.date, rec);
  }

  const todayKey = formatDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const cutoffMinutes = timeToMinutes(policy.alphaCutoff);
  const newlyMarkedAlphaDates: string[] = [];

  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDate = now.getDate();

  for (let day = 1; day <= todayDate; day++) {
    const candidate = new Date(year, month, day);
    const key = formatDateKey(candidate);
    if (!isWorkday(key, holidays)) continue;
    if (byDate.has(key)) continue;

    const hasPendingOrApprovedLeave = leaves.some(
      (lv) =>
        lv.status !== 'Ditolak' &&
        key >= lv.startDate &&
        key <= lv.endDate
    );
    if (hasPendingOrApprovedLeave) continue;

    const isToday = key === todayKey;
    if (isToday && !forceCutoffForToday && nowMinutes < cutoffMinutes) {
      continue;
    }

    byDate.set(key, {
      date: key,
      status: 'alpha',
      note: isToday
        ? `Tidak melakukan scan QR hingga batas ${policy.alphaCutoff} WIB`
        : 'Tidak ada presensi QR maupun pengajuan Izin/Sakit',
      autoGenerated: true,
    });
    newlyMarkedAlphaDates.push(key);
  }

  const sorted = Array.from(byDate.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  return { records: sorted, newlyMarkedAlphaDates };
}

/** Apply an approved Izin or Sakit request across its date range, overriding Alpha. */
export function applyLeaveToRecords(
  existingRecords: AttendanceRecord[],
  leave: LeaveRequest,
  holidays: string[] = []
): AttendanceRecord[] {
  if (leave.status !== 'Disetujui') {
    return existingRecords;
  }

  const byDate = new Map<string, AttendanceRecord>();
  for (const rec of existingRecords) {
    byDate.set(rec.date, rec);
  }

  const start = parseDateKey(leave.startDate);
  const end = parseDateKey(leave.endDate);
  const cursor = new Date(start);

  while (cursor <= end) {
    const key = formatDateKey(cursor);
    if (isWorkday(key, holidays)) {
      byDate.set(key, {
        date: key,
        status: leave.type,
        note: leave.reason,
        autoGenerated: false,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return Array.from(byDate.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
}

/** Summarize attendance counts, optionally filtered by YYYY-MM prefix. */
export function computeAttendanceSummary(
  records: AttendanceRecord[],
  monthPrefix?: string
): AttendanceSummary {
  const filtered = monthPrefix
    ? records.filter((r) => r.date.startsWith(monthPrefix))
    : records;

  const summary: AttendanceSummary = {
    hadir: 0,
    terlambat: 0,
    izin: 0,
    sakit: 0,
    alpha: 0,
    total: filtered.length,
  };

  for (const rec of filtered) {
    summary[rec.status] += 1;
  }

  return summary;
}

export type SupabaseLeaveType =
  | 'Excused Leave'
  | 'Sick Leave'
  | 'School Activity'
  | 'Half-Day Pass';
export type SupabaseLeaveStatus = 'Pending' | 'Approved' | 'Declined';
export type SupabaseAttendanceStatus =
  | 'Punctual'
  | 'Late Check-in'
  | 'Excused'
  | 'Sick Leave'
  | 'Alpha'
  | 'Awaiting QR';

export function toSupabaseLeaveType(type: 'izin' | 'sakit'): SupabaseLeaveType {
  return type === 'sakit' ? 'Sick Leave' : 'Excused Leave';
}

export function fromSupabaseLeaveType(type: SupabaseLeaveType): 'izin' | 'sakit' {
  return type === 'Sick Leave' ? 'sakit' : 'izin';
}

export function fromSupabaseLeaveStatus(
  status: SupabaseLeaveStatus
): 'Menunggu' | 'Disetujui' | 'Ditolak' {
  if (status === 'Approved') return 'Disetujui';
  if (status === 'Declined') return 'Ditolak';
  return 'Menunggu';
}

export function fromSupabaseAttendanceStatus(
  status: SupabaseAttendanceStatus
): AttendanceStatus | null {
  switch (status) {
    case 'Punctual':
      return 'hadir';
    case 'Late Check-in':
      return 'terlambat';
    case 'Excused':
      return 'izin';
    case 'Sick Leave':
      return 'sakit';
    case 'Alpha':
      return 'alpha';
    case 'Awaiting QR':
      return null;
  }
}
