import type {
  AttendanceStatus,
  BellSchedule,
  LeaveRequest,
  MonthlyTrendPoint,
  PresenceState,
  QrScanEvent,
  QrStation,
  SchoolClass,
  StaffMember,
  StaffRole,
  StationStatus,
  Student,
  StudentStatus,
  UserGender,
  WeekdayRatePoint,
} from '../types/attendance';

const SCHOOL_TZ = 'Asia/Jakarta';

export interface TodayAttendanceDbRow {
  id: string;
  student_code: string;
  name: string;
  homeroom: string;
  class_group: string;
  email: string;
  guardian_name: string | null;
  guardian_phone: string | null;
  portrait_seed: number;
  gender?: string | null;
  account_status: string;
  allowed_zones: string[] | null;
  presence: string | null;
  check_in_at: string | null;
  status: string | null;
  notes: string | null;
  last_station: string | null;
  recap_status: string | null;
  parent_notified_at: string | null;
  present_days: number | null;
  late_count_month: number | null;
}

export interface ScanDbRow {
  id: string;
  student_id: string | null;
  scanned_student_code: string;
  student_name: string;
  station_code: string;
  station_name: string;
  zone: string;
  direction: string;
  scan_method: string;
  result: string;
  scanned_at: string;
}

export interface LeaveJoinedDbRow {
  id: string;
  student_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  date_range_label: string;
  days: number;
  reason: string;
  attachment_name: string | null;
  attachment_url: string | null;
  approval_status: string;
  students?: {
    name: string;
    student_code: string;
    homeroom: string;
    class_group: string;
    portrait_seed: number;
    gender?: string | null;
  } | null;
}

export interface GateDbRow {
  station_code: string;
  name: string;
  zone: string;
  location: string;
  qr_mode: string;
  refresh_interval_sec: number;
  direction_mode: string;
  status: string;
  latency_ms: number;
  bell_start_min: number;
  bell_grace_min: number;
  alpha_cutoff_min: number;
  bell_end_min?: number;
  timezone?: string;
}

export interface ClassDbRow {
  id: string;
  name: string;
  short_label: string;
  homeroom_teacher: string;
  room: string;
}

export interface StaffDbRow {
  id: string;
  auth_user_id?: string | null;
  name: string;
  email: string;
  role: string;
  portrait_seed: number;
  gender?: string | null;
  is_active?: boolean;
}

export interface AttendanceHistoryDbRow {
  student_id?: string;
  attendance_date: string;
  presence: string;
  status: string;
  check_in_at: string | null;
  last_station?: string | null;
  notes?: string | null;
  recap_status?: string | null;
  parent_notified_at?: string | null;
}

export function formatSchoolClock(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: SCHOOL_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

function getSchoolDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SCHOOL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getSchoolMinutesOfDay(iso: string): number | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SCHOOL_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return h * 60 + m;
}

function normalizeGender(raw: string | null | undefined, seed = 1): UserGender {
  if (raw === 'Male' || raw === 'Female') return raw;
  return seed % 2 === 0 ? 'Male' : 'Female';
}

export function mapTodayAttendanceRow(row: TodayAttendanceDbRow): Student {
  const checkInTime = formatSchoolClock(row.check_in_at);
  return {
    id: row.id,
    studentCode: row.student_code,
    name: row.name,
    homeroom: row.homeroom,
    classGroup: row.class_group,
    email: row.email,
    guardianName: row.guardian_name ?? undefined,
    guardianPhone: row.guardian_phone ?? undefined,
    parentNotifiedAt: row.parent_notified_at ? formatSchoolClock(row.parent_notified_at) : undefined,
    portraitSeed: row.portrait_seed ?? 1,
    gender: normalizeGender(row.gender, row.portrait_seed ?? 1),
    accountStatus: (row.account_status as StudentStatus) ?? 'Active',
    allowedZones: row.allowed_zones?.length ? row.allowed_zones : ['Main Gate'],
    presence: (row.presence as PresenceState) ?? 'Absent',
    checkInTime,
    status: (row.status as AttendanceStatus) ?? 'Awaiting QR',
    notes: row.notes ?? 'Awaiting QR check-in',
    lastStation: row.last_station ?? 'Main Gate QR A1',
    lastScanTime: checkInTime,
    presentDays: Number(row.present_days ?? 0),
    lateCountMonth: Number(row.late_count_month ?? 0),
    recapStatus: (row.recap_status as Student['recapStatus']) ?? 'Needs Review',
  };
}

export function mapScanRow(row: ScanDbRow): QrScanEvent {
  const scanDateKey = getSchoolDateKey(new Date(row.scanned_at));
  const todayKey = getSchoolDateKey(new Date());
  return {
    id: row.id,
    timeLabel: formatSchoolClock(row.scanned_at),
    dateLabel: scanDateKey === todayKey ? 'Today' : scanDateKey,
    stationCode: row.station_code,
    studentId: row.student_id,
    studentName: row.student_name,
    studentCode: row.scanned_student_code,
    stationId: 'st-a1',
    stationName: row.station_name,
    zone: row.zone,
    direction: (row.direction as QrScanEvent['direction']) ?? 'Check-In',
    scanMethod: (row.scan_method as QrScanEvent['scanMethod']) ?? 'Mobile App',
    result: row.result as QrScanEvent['result'],
  };
}

export function mapLeaveRow(row: LeaveJoinedDbRow): LeaveRequest {
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.students?.name ?? 'Student',
    studentCode: row.students?.student_code ?? '',
    homeroom: row.students?.homeroom ?? '',
    classGroup: row.students?.class_group ?? '',
    portraitSeed: row.students?.portrait_seed ?? 1,
    gender: normalizeGender(row.students?.gender, row.students?.portrait_seed ?? 1),
    leaveType: row.leave_type as LeaveRequest['leaveType'],
    startDate: row.start_date,
    endDate: row.end_date,
    dateRange: row.date_range_label,
    days: Number(row.days),
    reason: row.reason,
    attachmentName: row.attachment_name ?? undefined,
    attachmentUrl: row.attachment_url ?? undefined,
    approvalStatus: row.approval_status as LeaveRequest['approvalStatus'],
  };
}

export function mapGateRow(
  row: GateDbRow,
  scansToday: number,
  successRate = 100
): QrStation {
  return {
    id: 'st-a1',
    name: row.name,
    zone: row.zone,
    location: row.location,
    qrMode: row.qr_mode as QrStation['qrMode'],
    refreshIntervalSec: Number(row.refresh_interval_sec ?? 5),
    scanSuccessRate: row.status === 'Offline' ? 0 : successRate,
    status: row.status as StationStatus,
    latencyMs: row.status === 'Offline' ? 0 : Number(row.latency_ms ?? 32),
    scansToday,
    directionMode: 'Entry Gate',
  };
}

export function mapGateToBellSchedule(
  row: Pick<GateDbRow, 'bell_start_min' | 'bell_grace_min' | 'alpha_cutoff_min'>
): BellSchedule {
  return {
    startTimeMin: Number(row.bell_start_min ?? 420),
    graceMinutes: Number(row.bell_grace_min ?? 0),
    alphaCutoffMin: Number(row.alpha_cutoff_min ?? 720),
  };
}

export function mapClassRow(row: ClassDbRow): SchoolClass {
  return {
    id: row.id,
    name: row.name,
    shortLabel: row.short_label,
    homeroomTeacher: row.homeroom_teacher,
    room: row.room,
  };
}

export function mapStaffRow(row: StaffDbRow): StaffMember {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as StaffRole,
    portraitSeed: row.portrait_seed ?? 1,
    gender: normalizeGender(row.gender, row.portrait_seed ?? 1),
  };
}

function parse12hHour(timeLabel: string): number | null {
  const m = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const period = m[3].toUpperCase();
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return h;
}

export function computeGateThroughputSeries(
  events: QrScanEvent[]
): Array<{ hour: string; windowLabel: string; scans: number }> {
  const buckets = [
    { hour: '06:00', windowLabel: '00:00–06:59', minH: 0, maxH: 6, scans: 0 },
    { hour: '07:00', windowLabel: '07:00–07:59', minH: 7, maxH: 7, scans: 0 },
    { hour: '08:00', windowLabel: '08:00–11:59', minH: 8, maxH: 11, scans: 0 },
    { hour: '12:00', windowLabel: '12:00–13:59', minH: 12, maxH: 13, scans: 0 },
    { hour: '14:00', windowLabel: '14:00–14:59', minH: 14, maxH: 14, scans: 0 },
    { hour: '15:00', windowLabel: '15:00–16:59', minH: 15, maxH: 16, scans: 0 },
    { hour: '17:00', windowLabel: '17:00–23:59', minH: 17, maxH: 23, scans: 0 },
  ];

  for (const ev of events) {
    if (ev.dateLabel !== 'Today') continue;
    const hour = parse12hHour(ev.timeLabel);
    if (hour === null) continue;
    const bucket = buckets.find((b) => hour >= b.minH && hour <= b.maxH);
    if (bucket) bucket.scans += 1;
  }

  return buckets.map(({ hour, windowLabel, scans }) => ({ hour, windowLabel, scans }));
}

function formatMinAs12h(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeMonthlyCheckInTrends(
  historyRows: AttendanceHistoryDbRow[],
  range: '6m' | '30d' | '7d'
): MonthlyTrendPoint[] {
  const checkIns = historyRows
    .map((r) => {
      if (r.presence !== 'Check-In' || !r.check_in_at) return null;
      const mins = getSchoolMinutesOfDay(r.check_in_at);
      if (mins === null) return null;
      return { date: r.attendance_date, mins };
    })
    .filter((v): v is { date: string; mins: number } => v !== null)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (checkIns.length === 0) return [];

  if (range === '7d') {
    const byDate = new Map<string, number[]>();
    for (const item of checkIns) {
      const list = byDate.get(item.date) ?? [];
      list.push(item.mins);
      byDate.set(item.date, list);
    }
    return Array.from(byDate.entries())
      .slice(-7)
      .map(([dateKey, minsList]) => {
        const avg = Math.round(minsList.reduce((s, m) => s + m, 0) / minsList.length);
        const [, mm, dd] = dateKey.split('-');
        return {
          month: `${dd}/${mm}`,
          avgCheckInMin: avg,
          checkInLabel: formatMinAs12h(avg),
        };
      });
  }

  const groups = new Map<string, number[]>();
  for (const item of checkIns) {
    let key: string;
    if (range === '6m') {
      const mIdx = Number(item.date.slice(5, 7)) - 1;
      key = MONTH_SHORT[mIdx] ?? item.date.slice(0, 7);
    } else {
      const day = Number(item.date.slice(8, 10));
      const week = Math.min(4, Math.floor((day - 1) / 7) + 1);
      key = `W${week}`;
    }
    const list = groups.get(key) ?? [];
    list.push(item.mins);
    groups.set(key, list);
  }

  return Array.from(groups.entries()).map(([month, minsList]) => {
    const avg = Math.round(minsList.reduce((s, m) => s + m, 0) / minsList.length);
    return {
      month,
      avgCheckInMin: avg,
      checkInLabel: formatMinAs12h(avg),
    };
  });
}

export function computeWeekdayOnTimeRates(
  historyRows: AttendanceHistoryDbRow[]
): WeekdayRatePoint[] {
  const defs = [
    { dow: 1, day: 'M', fullDay: 'Monday' },
    { dow: 2, day: 'T', fullDay: 'Tuesday' },
    { dow: 3, day: 'W', fullDay: 'Wednesday' },
    { dow: 4, day: 'T', fullDay: 'Thursday' },
    { dow: 5, day: 'F', fullDay: 'Friday' },
    { dow: 6, day: 'S', fullDay: 'Saturday' },
    { dow: 0, day: 'S', fullDay: 'Sunday' },
  ];

  const stats = new Map<number, { punctual: number; total: number }>();
  for (const row of historyRows) {
    if (row.presence !== 'Check-In') continue;
    const [y, m, d] = row.attendance_date.split('-').map(Number);
    const dow = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
    const cur = stats.get(dow) ?? { punctual: 0, total: 0 };
    cur.total += 1;
    if (row.status === 'Punctual' || row.status === 'Excused') {
      cur.punctual += 1;
    }
    stats.set(dow, cur);
  }

  let bestDow = -1;
  let bestRate = -1;
  const computed = defs.map((def) => {
    const s = stats.get(def.dow);
    const rate = s && s.total > 0 ? Math.round((s.punctual / s.total) * 100) : 0;
    if (s && s.total > 0 && rate > bestRate) {
      bestRate = rate;
      bestDow = def.dow;
    }
    return { ...def, rate };
  });

  return computed.map(({ dow, day, fullDay, rate }) => ({
    day,
    fullDay,
    rate,
    highlight: dow === bestDow && bestRate > 0,
  }));
}
