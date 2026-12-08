import type {
  AttendanceStatus,
  BellSchedule,
  LeaveRequest,
  QrScanEvent,
  QrStation,
  SchoolClass,
  StaffMember,
  Student,
} from '../types/attendance.ts';
import { requireSupabase } from '../lib/supabase.ts';
import {
  formatSchoolClock,
  mapClassRow,
  mapGateRow,
  mapGateToBellSchedule,
  mapLeaveRow,
  mapScanRow,
  mapStaffRow,
  mapTodayAttendanceRow,
  type AttendanceHistoryDbRow,
  type ClassDbRow,
  type GateDbRow,
  type LeaveJoinedDbRow,
  type ScanDbRow,
  type StaffDbRow,
  type TodayAttendanceDbRow,
} from '../lib/supabaseMappers.ts';

export type EditableStudentFields = Partial<
  Pick<
    Student,
    | 'name'
    | 'email'
    | 'classGroup'
    | 'homeroom'
    | 'accountStatus'
    | 'allowedZones'
    | 'notes'
    | 'guardianName'
    | 'guardianPhone'
    | 'gender'
  >
>;

export interface DashboardBootstrapData {
  students: Student[];
  classes: SchoolClass[];
  station: QrStation;
  bellSchedule: BellSchedule;
  events: QrScanEvent[];
  leaveRequests: LeaveRequest[];
  staff: StaffMember[];
  historyRows: AttendanceHistoryDbRow[];
}

export function extractStorageObjectPath(raw: string | null | undefined): string | null {
  const val = raw?.trim();
  if (!val) return null;
  if (!val.startsWith('http://') && !val.startsWith('https://')) {
    return val.replace(/^\/+/, '');
  }
  const marker = '/leave-attachments/';
  const idx = val.indexOf(marker);
  if (idx === -1) return null;
  const after = val.slice(idx + marker.length).split('?')[0];
  return after || null;
}

export async function getSignedLeaveAttachmentUrl(
  rawPath: string | null | undefined
): Promise<string | null> {
  const objectPath = extractStorageObjectPath(rawPath);
  if (!objectPath) return null;
  const client = requireSupabase();
  const { data, error } = await client.storage
    .from('leave-attachments')
    .createSignedUrl(objectPath, 300);
  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}

function getSchoolTodayKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

const GATE_SAFE_COLUMNS =
  'station_code, name, zone, location, qr_mode, refresh_interval_sec, direction_mode, status, latency_ms, bell_start_min, bell_grace_min, alpha_cutoff_min, bell_end_min, timezone';

async function fetchPaginatedAttendance(
  fromKey: string,
  toKey?: string
): Promise<AttendanceHistoryDbRow[]> {
  const client = requireSupabase();
  const pageSize = 1000;
  const maxPages = 10;
  const all: AttendanceHistoryDbRow[] = [];

  for (let page = 0; page < maxPages; page += 1) {
    const start = page * pageSize;
    const end = start + pageSize - 1;
    let query = client
      .from('attendance')
      .select(
        'student_id, attendance_date, presence, status, check_in_at, last_station, notes, recap_status, parent_notified_at'
      )
      .gte('attendance_date', fromKey)
      .order('attendance_date', { ascending: false })
      .range(start, end);

    if (toKey) {
      query = query.lte('attendance_date', toKey);
    }

    const { data, error } = await query;
    if (error) throw error;
    const rows = (data ?? []) as AttendanceHistoryDbRow[];
    all.push(...rows);
    if (rows.length < pageSize) break;
  }

  return all;
}

export async function fetchDashboardBootstrap(): Promise<DashboardBootstrapData> {
  const client = requireSupabase();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const fromDateKey = sixMonthsAgo.toISOString().slice(0, 10);

  const [
    todayRes,
    classesRes,
    gateRes,
    scansRes,
    leavesRes,
    staffRes,
    historyRows,
  ] = await Promise.all([
    client.from('today_attendance').select('*').order('student_code', { ascending: true }),
    client.from('classes').select('*').order('name', { ascending: true }),
    client.from('gate').select(GATE_SAFE_COLUMNS).eq('id', 1).single(),
    client
      .from('scans')
      .select('*')
      .order('scanned_at', { ascending: false })
      .limit(100),
    client
      .from('leaves')
      .select(
        'id, student_id, leave_type, start_date, end_date, date_range_label, days, reason, attachment_name, attachment_url, approval_status, created_at, students(name, student_code, homeroom, class_group, portrait_seed, gender)'
      )
      .order('created_at', { ascending: false }),
    client
      .from('staff')
      .select('id, auth_user_id, name, email, role, portrait_seed, gender, is_active')
      .eq('is_active', true)
      .order('created_at', { ascending: true }),
    fetchPaginatedAttendance(fromDateKey),
  ]);

  if (todayRes.error) throw todayRes.error;
  if (classesRes.error) throw classesRes.error;
  if (gateRes.error) throw gateRes.error;
  if (scansRes.error) throw scansRes.error;
  if (leavesRes.error) throw leavesRes.error;
  if (staffRes.error) throw staffRes.error;

  const events = ((scansRes.data ?? []) as ScanDbRow[]).map(mapScanRow);
  const todayScans = events.filter((e) => e.dateLabel === 'Today');
  const grantedToday = todayScans.filter((e) => e.result === 'Granted').length;
  const successRate =
    todayScans.length > 0 ? Number(((grantedToday / todayScans.length) * 100).toFixed(1)) : 100;

  const gateRow = gateRes.data as GateDbRow;

  return {
    students: ((todayRes.data ?? []) as TodayAttendanceDbRow[]).map(mapTodayAttendanceRow),
    classes: ((classesRes.data ?? []) as ClassDbRow[]).map(mapClassRow),
    station: mapGateRow(gateRow, todayScans.length, successRate),
    bellSchedule: mapGateToBellSchedule(gateRow),
    events,
    leaveRequests: ((leavesRes.data ?? []) as unknown as LeaveJoinedDbRow[]).map(mapLeaveRow),
    staff: ((staffRes.data ?? []) as StaffDbRow[]).map(mapStaffRow),
    historyRows,
  };
}

export async function fetchAttendanceForDate(
  dateKey: string,
  students: Student[]
): Promise<Student[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('attendance')
    .select(
      'student_id, attendance_date, presence, status, check_in_at, last_station, notes, recap_status, parent_notified_at'
    )
    .eq('attendance_date', dateKey);

  if (error) throw error;

  const byStudent = new Map<string, AttendanceHistoryDbRow>();
  for (const row of (data ?? []) as AttendanceHistoryDbRow[]) {
    if (row.student_id) byStudent.set(row.student_id, row);
  }

  return students.map((st) => {
    const rec = byStudent.get(st.id);
    if (!rec) {
      return {
        ...st,
        presence: 'Absent',
        checkInTime: '—',
        status: 'Awaiting QR',
        notes: `No attendance record on ${dateKey}`,
        lastScanTime: '—',
        recapStatus: 'Needs Review',
      };
    }
    const clock = formatSchoolClock(rec.check_in_at);
    return {
      ...st,
      presence: (rec.presence as Student['presence']) ?? 'Absent',
      checkInTime: clock,
      status: (rec.status as AttendanceStatus) ?? 'Awaiting QR',
      notes: rec.notes ?? '',
      lastStation: rec.last_station ?? st.lastStation,
      lastScanTime: clock,
      recapStatus: (rec.recap_status as Student['recapStatus']) ?? 'Needs Review',
      parentNotifiedAt: rec.parent_notified_at
        ? formatSchoolClock(rec.parent_notified_at)
        : undefined,
    };
  });
}

export async function fetchAttendanceRange(
  fromKey: string,
  toKey: string
): Promise<AttendanceHistoryDbRow[]> {
  return fetchPaginatedAttendance(fromKey, toKey);
}

export async function markStudentAttendanceRpc(
  studentIds: string[],
  status: AttendanceStatus,
  customNote?: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('mark_student_attendance', {
    p_student_ids: studentIds,
    p_status: status,
    p_custom_note: customNote ?? null,
  });
  if (error) throw error;
}

export async function notifyGuardianRpc(
  studentId: string,
  noteOverride?: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('notify_guardian', {
    p_student_id: studentId,
    p_note_override: noteOverride ?? null,
  });
  if (error) throw error;
}

export async function approveRecapRpc(studentIds: string[]): Promise<void> {
  if (!studentIds.length) return;
  const client = requireSupabase();
  const { error } = await client.rpc('approve_recap', {
    p_student_ids: studentIds,
  });
  if (error) throw error;
}

export async function updateBellScheduleRpc(
  next: BellSchedule,
  recalculateToday: boolean
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('update_bell_schedule', {
    p_bell_start_min: next.startTimeMin,
    p_bell_grace_min: next.graceMinutes,
    p_alpha_cutoff_min: next.alphaCutoffMin,
    p_recalculate_today: recalculateToday,
  });
  if (error) throw error;
}

export async function updateGateSettings(
  updates: Partial<{
    status: QrStation['status'];
    qr_mode: QrStation['qrMode'];
    refresh_interval_sec: number;
    name: string;
    zone: string;
    location: string;
    latency_ms: number;
  }>
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('gate').update(updates).eq('id', 1);
  if (error) throw error;
}

export async function updateStudentRecord(
  studentId: string,
  updates: EditableStudentFields
): Promise<void> {
  const client = requireSupabase();
  const payload: Record<string, unknown> = {};
  if (updates.name !== undefined) payload.name = updates.name.trim();
  if (updates.email !== undefined) payload.email = updates.email.trim().toLowerCase();
  if (updates.classGroup !== undefined) payload.class_group = updates.classGroup;
  if (updates.homeroom !== undefined) payload.homeroom = updates.homeroom;
  if (updates.accountStatus !== undefined) payload.account_status = updates.accountStatus;
  if (updates.allowedZones !== undefined) payload.allowed_zones = updates.allowedZones;
  if (updates.guardianName !== undefined) payload.guardian_name = updates.guardianName || null;
  if (updates.guardianPhone !== undefined) payload.guardian_phone = updates.guardianPhone || null;
  if (updates.gender !== undefined) payload.gender = updates.gender;

  if (Object.keys(payload).length > 0) {
    const { error } = await client.from('students').update(payload).eq('id', studentId);
    if (error) throw error;
  }

  if (updates.notes !== undefined) {
    const todayKey = getSchoolTodayKey();
    const { data: existing } = await client
      .from('attendance')
      .select('id')
      .eq('student_id', studentId)
      .eq('attendance_date', todayKey)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await client
        .from('attendance')
        .update({ notes: updates.notes })
        .eq('id', existing.id);
      if (error) throw error;
    } else {
      const { error } = await client.from('attendance').insert({
        student_id: studentId,
        attendance_date: todayKey,
        presence: 'Absent',
        status: 'Awaiting QR',
        notes: updates.notes,
        recap_status: 'Needs Review',
      });
      if (error) throw error;
    }
  }
}

export async function bulkUpdateStudentsRecord(
  studentIds: string[],
  updates: Partial<Pick<Student, 'classGroup' | 'homeroom' | 'accountStatus'>>
): Promise<void> {
  if (!studentIds.length) return;
  const client = requireSupabase();
  const payload: Record<string, unknown> = {};
  if (updates.classGroup !== undefined) payload.class_group = updates.classGroup;
  if (updates.homeroom !== undefined) payload.homeroom = updates.homeroom;
  if (updates.accountStatus !== undefined) payload.account_status = updates.accountStatus;

  const { error } = await client.from('students').update(payload).in('id', studentIds);
  if (error) throw error;
}

export async function createClassRecord(input: {
  name: string;
  shortLabel: string;
  homeroomTeacher: string;
  room: string;
}): Promise<SchoolClass> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('classes')
    .insert({
      name: input.name,
      short_label: input.shortLabel,
      homeroom_teacher: input.homeroomTeacher,
      room: input.room,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapClassRow(data as ClassDbRow);
}

export async function renameClassRpc(
  classId: string,
  updates: { name: string; shortLabel: string; homeroomTeacher: string; room: string }
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('rename_class', {
    p_class_id: classId,
    p_name: updates.name,
    p_short_label: updates.shortLabel,
    p_teacher: updates.homeroomTeacher,
    p_room: updates.room,
  });
  if (error) throw error;
}

export async function deleteClassRpc(classId: string, reassignTo?: string): Promise<number> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('delete_class_and_reassign', {
    p_class_id: classId,
    p_reassign_to: reassignTo ?? null,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function createLeaveRecord(input: {
  studentId: string;
  leaveType: LeaveRequest['leaveType'];
  startDate: string;
  endDate: string;
  dateRange: string;
  days: number;
  reason: string;
  attachmentName?: string;
  attachmentUrl?: string;
  autoApprove: boolean;
}): Promise<void> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('leaves')
    .insert({
      student_id: input.studentId,
      leave_type: input.leaveType,
      start_date: input.startDate,
      end_date: input.endDate,
      date_range_label: input.dateRange,
      days: input.days,
      reason: input.reason,
      attachment_name: input.attachmentName ?? null,
      attachment_url: input.attachmentUrl ?? null,
      approval_status: 'Pending',
    })
    .select('id')
    .single();
  if (error) throw error;

  if (input.autoApprove && data?.id) {
    await reviewLeaveRpc(data.id, 'Approved');
  }
}

export async function reviewLeaveRpc(
  leaveId: string,
  decision: 'Approved' | 'Declined'
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('review_leave', {
    p_leave_id: leaveId,
    p_decision: decision,
  });
  if (error) throw error;
}

export async function deleteLeaveRecord(leaveId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('leaves').delete().eq('id', leaveId);
  if (error) throw error;
}
