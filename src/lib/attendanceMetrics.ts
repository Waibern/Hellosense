import type {
  AttendanceStatus,
  BellSchedule,
  LeaveRequest,
  QrScanEvent,
  QrStation,
  Student,
} from '../types/attendance.ts';

export function deriveClassShortLabel(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'Class';
  const gradeMatch = cleaned.match(/(\d{1,2})/);
  const parts = cleaned.split(/[·\-–/]/).map((p) => p.trim()).filter(Boolean);
  if (gradeMatch && parts.length > 1) {
    const suffix = parts[1].replace(/[^A-Za-z0-9]/g, '').slice(0, 3);
    return `${gradeMatch[1]}·${suffix || 'Cls'}`;
  }
  if (parts.length >= 2) {
    return `${parts[0].slice(0, 4)}·${parts[1].slice(0, 3)}`;
  }
  return cleaned.slice(0, 6);
}

export function formatBellCutoffLabel(bell: BellSchedule): string {
  return formatMinutesAsClock(bell.startTimeMin + bell.graceMinutes);
}

export function formatAlphaCutoffLabel(bell: BellSchedule): string {
  return formatMinutesAsClock(bell.alphaCutoffMin ?? 12 * 60);
}

export function parseClockMinutes(clock: string): number | null {
  const match = clock.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function formatMinutesAsClock(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

export function computeAverageClockTimes(students: Student[]): {
  avgCheckInLabel: string;
} {
  const checkInMins = students
    .map((s) => parseClockMinutes(s.checkInTime))
    .filter((v): v is number => v !== null);

  const avgIn = checkInMins.length
    ? checkInMins.reduce((sum, m) => sum + m, 0) / checkInMins.length
    : 415; // 06:55 AM

  return {
    avgCheckInLabel: formatMinutesAsClock(avgIn),
  };
}

function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const MONTH_INDEX_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

export function isLeaveCoveringDate(leave: LeaveRequest, targetDate: Date = new Date()): boolean {
  const targetKey = formatLocalDateKey(targetDate);
  if (leave.startDate && leave.endDate) {
    return targetKey >= leave.startDate && targetKey <= leave.endDate;
  }
  const label = leave.dateRange.trim().toLowerCase();
  if (!label || label.includes('today')) return true;

  const matches = [...label.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})\b/g)];
  if (matches.length === 0) return true;

  const year = targetDate.getFullYear();
  const toKey = (mStr: string, dStr: string) =>
    formatLocalDateKey(new Date(year, MONTH_INDEX_MAP[mStr] ?? targetDate.getMonth(), Number(dStr)));

  const startKey = toKey(matches[0][1], matches[0][2]);
  const endKey =
    matches.length > 1 ? toKey(matches[matches.length - 1][1], matches[matches.length - 1][2]) : startKey;

  return targetKey >= startKey && targetKey <= endKey;
}

/**
 * Resolves a student's attendance status:
 * - Checked-in students keep their arrival status (`Punctual` / `Late Check-in` / `Excused`).
 * - Absent students with an Approved leave covering today get `Sick Leave` or `Excused`.
 * - Absent students with a Pending leave covering today pause auto-Alpha (`Awaiting QR`).
 * - Unmarked absent students only receive `Alpha` once current time passes `alphaCutoffMin` (default 12:00);
 *   prior to that cutoff they show `Awaiting QR`.
 */
export function resolveStudentAttendanceStatus(
  student: Student,
  leaveRequests: LeaveRequest[],
  alphaCutoffMin = 12 * 60,
  now: Date = new Date()
): AttendanceStatus {
  if (student.presence !== 'Absent') {
    return student.status === 'Alpha' || student.status === 'Awaiting QR'
      ? 'Punctual'
      : student.status;
  }

  const todayLeaves = leaveRequests.filter(
    (lv) =>
      lv.studentId === student.id &&
      lv.approvalStatus !== 'Declined' &&
      isLeaveCoveringDate(lv, now)
  );

  const approvedLeave = todayLeaves.find((lv) => lv.approvalStatus === 'Approved');
  if (approvedLeave) {
    return approvedLeave.leaveType === 'Sick Leave' ? 'Sick Leave' : 'Excused';
  }

  const pendingLeave = todayLeaves.find((lv) => lv.approvalStatus === 'Pending');
  if (pendingLeave) {
    return 'Awaiting QR';
  }

  if (student.status === 'Sick Leave' || student.status === 'Excused') {
    if (student.notes.includes('Marked by teacher')) return student.status;
    const anyTodayLeave = leaveRequests.some(
      (lv) => lv.studentId === student.id && isLeaveCoveringDate(lv, now)
    );
    if (!anyTodayLeave) return student.status;
  }

  if (student.status === 'Alpha' && student.notes.includes('Marked by teacher')) {
    return 'Alpha';
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= alphaCutoffMin ? 'Alpha' : 'Awaiting QR';
}

export function normalizeStudentsWithAlpha(
  students: Student[],
  leaveRequests: LeaveRequest[],
  alphaCutoffMin = 12 * 60,
  now: Date = new Date()
): Student[] {
  const cutoffLabel = formatMinutesAsClock(alphaCutoffMin);
  return students.map((st) => {
    const resolved = resolveStudentAttendanceStatus(st, leaveRequests, alphaCutoffMin, now);
    const pendingLeave =
      st.presence === 'Absent'
        ? leaveRequests.find(
            (lv) =>
              lv.studentId === st.id &&
              lv.approvalStatus === 'Pending' &&
              isLeaveCoveringDate(lv, now)
          )
        : undefined;

    const nextNotes =
      resolved === 'Alpha' && st.status !== 'Alpha'
        ? `Did not check in before ${cutoffLabel} · No sick or izin notice`
        : resolved === 'Awaiting QR' && pendingLeave
        ? `Pending ${pendingLeave.leaveType} · awaiting review`
        : resolved === 'Awaiting QR' && st.status !== 'Awaiting QR'
        ? `Awaiting QR check-in (Alpha after ${cutoffLabel})`
        : st.notes;

    if (resolved === st.status && nextNotes === st.notes) return st;
    return {
      ...st,
      status: resolved,
      notes: nextNotes,
    };
  });
}

export interface StudentRecapRow {
  st: Student;
  stLeaves: LeaveRequest[];
  presentDays: number;
  excusedDays: number;
  sickDays: number;
  alphaDays: number;
  attendanceRate: number;
  excusedRate: number;
  sickRate: number;
  alphaRate: number;
  punctuality: number;
}

export interface RecapCycleSummary {
  rows: StudentRecapRow[];
  attendanceRate: number;
  excusedRate: number;
  sickRate: number;
  alphaRate: number;
  totalPresent: number;
  totalScheduled: number;
  totalExcused: number;
  totalSick: number;
  totalAlpha: number;
  excusedCount: number;
  sickCount: number;
  alphaCount: number;
  approvedCount: number;
}

export interface RecapDateWindow {
  fromKey: string;
  toKey: string;
}

export interface RecapAttendanceRowInput {
  student_id?: string;
  attendance_date: string;
  presence: string;
  status: string;
}

function doesLeaveOverlapWindow(lv: LeaveRequest, win?: RecapDateWindow): boolean {
  if (!win) return true;
  if (!lv.startDate || !lv.endDate) return true;
  return lv.startDate <= win.toKey && lv.endDate >= win.fromKey;
}

export function computeRecapSummary(
  students: Student[],
  leaveRequests: LeaveRequest[],
  scheduledDays = 10,
  pickerMode: 'single' | 'range' = 'range',
  rangeRows?: RecapAttendanceRowInput[],
  dateWindow?: RecapDateWindow
): RecapCycleSummary {
  const scopedLeaves = leaveRequests.filter((lv) => doesLeaveOverlapWindow(lv, dateWindow));

  const rows: StudentRecapRow[] = students.map((st) => {
    const stLeaves = scopedLeaves.filter(
      (lv) => lv.studentId === st.id && lv.approvalStatus !== 'Declined'
    );

    if (rangeRows !== undefined) {
      const stRows = rangeRows.filter((r) => r.student_id === st.id);
      const presentDays = Math.min(
        scheduledDays,
        stRows.filter((r) => r.presence === 'Check-In').length
      );
      const sickDaysFromRows = stRows.filter((r) => r.status === 'Sick Leave').length;
      const excusedDaysFromRows = stRows.filter((r) => r.status === 'Excused').length;

      const sickDays = Math.min(
        scheduledDays,
        Math.max(
          sickDaysFromRows,
          stLeaves
            .filter((lv) => lv.leaveType === 'Sick Leave' && lv.approvalStatus === 'Approved')
            .reduce((sum, lv) => sum + Math.min(lv.days, scheduledDays), 0)
        )
      );
      const excusedDays = Math.min(
        Math.max(0, scheduledDays - sickDays),
        Math.max(
          excusedDaysFromRows,
          stLeaves
            .filter((lv) => lv.leaveType !== 'Sick Leave' && lv.approvalStatus === 'Approved')
            .reduce((sum, lv) => sum + Math.min(lv.days, scheduledDays), 0)
        )
      );
      const alphaDays = Math.max(
        stRows.filter((r) => r.status === 'Alpha').length,
        Math.max(0, Number((scheduledDays - presentDays - excusedDays - sickDays).toFixed(1)))
      );
      const lateCount = stRows.filter((r) => r.status === 'Late Check-in').length;
      const attendanceRate = Math.min(100, Math.round((presentDays / scheduledDays) * 100));
      const excusedRate = Math.min(100, Math.round((excusedDays / scheduledDays) * 100));
      const sickRate = Math.min(100, Math.round((sickDays / scheduledDays) * 100));
      const alphaRate = Math.min(100, Math.round((alphaDays / scheduledDays) * 100));
      const punctuality =
        presentDays > 0
          ? Math.max(0, Math.round(((presentDays - lateCount) / presentDays) * 100))
          : 100;

      return {
        st: { ...st, presentDays, lateCountMonth: lateCount },
        stLeaves,
        presentDays,
        excusedDays,
        sickDays,
        alphaDays,
        attendanceRate,
        excusedRate,
        sickRate,
        alphaRate,
        punctuality,
      };
    }

    const multiplier = Number((scheduledDays / 10).toFixed(2));
    const sickDays = Math.min(
      scheduledDays,
      stLeaves
        .filter((lv) => lv.leaveType === 'Sick Leave')
        .reduce((sum, lv) => sum + Math.min(lv.days, scheduledDays), 0)
    );
    const excusedDays = Math.min(
      Math.max(0, scheduledDays - sickDays),
      stLeaves
        .filter((lv) => lv.leaveType !== 'Sick Leave')
        .reduce((sum, lv) => sum + Math.min(lv.days, scheduledDays), 0)
    );

    const rawPresentDays =
      pickerMode === 'single'
        ? st.presence === 'Absent'
          ? 0
          : 1
        : Number((st.presentDays * multiplier).toFixed(1));

    const presentDays = Math.min(
      scheduledDays,
      Math.max(
        0,
        Number(Math.min(rawPresentDays, scheduledDays - excusedDays - sickDays).toFixed(1))
      )
    );

    const unexcusedGap = Math.max(
      0,
      Number((scheduledDays - presentDays - excusedDays - sickDays).toFixed(1))
    );
    const alphaDays =
      pickerMode === 'single'
        ? st.presence === 'Absent' && excusedDays === 0 && sickDays === 0
          ? 1
          : 0
        : st.status === 'Alpha' || (st.presence === 'Absent' && excusedDays === 0 && sickDays === 0)
        ? Math.max(1, unexcusedGap)
        : unexcusedGap;

    const attendanceRate = Math.min(100, Math.round((presentDays / scheduledDays) * 100));
    const excusedRate = Math.min(100, Math.round((excusedDays / scheduledDays) * 100));
    const sickRate = Math.min(100, Math.round((sickDays / scheduledDays) * 100));
    const alphaRate = Math.min(100, Math.round((alphaDays / scheduledDays) * 100));
    const punctuality = Math.max(70, 100 - st.lateCountMonth * 5);

    return {
      st,
      stLeaves,
      presentDays,
      excusedDays,
      sickDays,
      alphaDays,
      attendanceRate,
      excusedRate,
      sickRate,
      alphaRate,
      punctuality,
    };
  });

  const totalScheduled = students.length * scheduledDays || 1;
  const totalPresent = rows.reduce((s, r) => s + r.presentDays, 0);
  const totalExcused = rows.reduce((s, r) => s + r.excusedDays, 0);
  const totalSick = rows.reduce((s, r) => s + r.sickDays, 0);
  const totalAlpha = rows.reduce((s, r) => s + r.alphaDays, 0);
  const activeLeaves = scopedLeaves.filter((lv) => lv.approvalStatus !== 'Declined');

  return {
    rows,
    attendanceRate: Number(((totalPresent / totalScheduled) * 100).toFixed(1)),
    excusedRate: Number(((totalExcused / totalScheduled) * 100).toFixed(1)),
    sickRate: Number(((totalSick / totalScheduled) * 100).toFixed(1)),
    alphaRate: Number(((totalAlpha / totalScheduled) * 100).toFixed(1)),
    totalPresent: Number(totalPresent.toFixed(1)),
    totalScheduled: Number(totalScheduled.toFixed(1)),
    totalExcused: Number(totalExcused.toFixed(1)),
    totalSick: Number(totalSick.toFixed(1)),
    totalAlpha: Number(totalAlpha.toFixed(1)),
    excusedCount: activeLeaves.filter((l) => l.leaveType !== 'Sick Leave').length,
    sickCount: activeLeaves.filter((l) => l.leaveType === 'Sick Leave').length,
    alphaCount: rows.filter((r) => r.alphaDays > 0).length,
    approvedCount: students.filter((s) => s.recapStatus === 'Approved').length,
  };
}

export function computeSchoolSnapshot(
  students: Student[],
  leaveRequests: LeaveRequest[],
  stations: QrStation[],
  events: QrScanEvent[],
  alphaCutoffMin = 12 * 60
) {
  const totalStudents = students.length;
  const activeStudents = students.filter((s) => s.accountStatus === 'Active').length;
  const suspendedStudents = students.filter((s) => s.accountStatus === 'Suspended').length;
  const checkedInCount = students.filter((s) => s.presence === 'Check-In').length;
  const presentTodayCount = checkedInCount;
  const absentCount = students.filter((s) => s.presence === 'Absent').length;
  const alphaStudentsCount = students.filter(
    (s) => resolveStudentAttendanceStatus(s, leaveRequests, alphaCutoffMin) === 'Alpha'
  ).length;
  const atSchoolPct = totalStudents ? Math.round((checkedInCount / totalStudents) * 100) : 0;

  const presentOrChecked = students.filter((s) => s.presence !== 'Absent');
  const punctualCount = presentOrChecked.filter(
    (s) => s.status === 'Punctual' || s.status === 'Excused'
  ).length;
  const onTimeRatePct = presentOrChecked.length
    ? Math.round((punctualCount / presentOrChecked.length) * 100)
    : 0;

  const totalScansToday = stations.reduce((sum, s) => sum + s.scansToday, 0);
  const deniedCount = events.filter((e) => e.result !== 'Granted').length;
  const pendingLeavesCount = leaveRequests.filter((l) => l.approvalStatus === 'Pending').length;

  const totalLateOrAbsent = students.filter(
    (s) => s.presence === 'Absent' || s.status === 'Late Check-in'
  ).length;
  const riskPct = totalStudents
    ? Math.min(35, Math.max(4, Math.round((totalLateOrAbsent / totalStudents) * 40)))
    : 12;

  const { avgCheckInLabel } = computeAverageClockTimes(students);
  const recap = computeRecapSummary(students, leaveRequests, 10, 'range');

  return {
    totalStudents,
    activeStudents,
    suspendedStudents,
    checkedInCount,
    presentTodayCount,
    absentCount,
    alphaStudentsCount,
    atSchoolPct,
    onTimeRatePct,
    totalScansToday,
    deniedCount,
    pendingLeavesCount,
    riskPct,
    avgCheckInLabel,
    recap,
  };
}

export interface StudentRiskSignal {
  student: Student;
  severity: 'High' | 'Medium';
  reasons: string[];
  attendanceRate: number;
}

export function computeAtRiskStudents(
  students: Student[],
  leaveRequests: LeaveRequest[],
  alphaCutoffMin = 12 * 60
): StudentRiskSignal[] {
  const results: StudentRiskSignal[] = [];

  for (const st of students) {
    const resolved = resolveStudentAttendanceStatus(st, leaveRequests, alphaCutoffMin);
    const attendanceRate = Math.min(100, Math.round((st.presentDays / 10) * 100));
    const reasons: string[] = [];

    if (st.accountStatus === 'Suspended') reasons.push('Account suspended');
    if (resolved === 'Alpha') reasons.push('Unexcused Alpha today');
    if (st.lateCountMonth >= 2) reasons.push(`${st.lateCountMonth} late arrivals this month`);
    if (attendanceRate < 85) reasons.push(`${attendanceRate}% attendance (<85%)`);

    if (reasons.length > 0) {
      const severity: 'High' | 'Medium' =
        resolved === 'Alpha' || st.accountStatus === 'Suspended' || attendanceRate < 75 || st.lateCountMonth >= 3
          ? 'High'
          : 'Medium';
      results.push({ student: st, severity, reasons, attendanceRate });
    }
  }

  return results.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'High' ? -1 : 1;
    return a.attendanceRate - b.attendanceRate;
  });
}
