import { toSupabaseLeaveType } from '../lib/attendance-engine.ts';
import { requireSupabase, supabase } from '../lib/supabase.ts';
import {
  mapAttendanceRowsToRecords,
  mapGateStatusToPolicy,
  mapLeaveRowsToRequests,
  mapStudentRowToProfile,
  type AttendanceDbRow,
  type GateStatusRow,
  type LeaveDbRow,
  type StudentDbRow,
} from '../lib/supabaseMappers.ts';
import type {
  AttendanceRecord,
  LeaveRequest,
  LeaveType,
  ParsedQrPayload,
  ShiftPolicy,
  UserProfile,
} from '../types/attendance.ts';

export interface GateRuntimePolicy extends ShiftPolicy {
  qrMode: string;
  status: string;
  gateName: string;
}

export interface StudentPortalData {
  authUserId: string;
  profile: UserProfile;
  policy: GateRuntimePolicy;
  records: AttendanceRecord[];
  leaves: LeaveRequest[];
}

export async function signInStudent(
  email: string,
  password: string
): Promise<{ ok: boolean; authUserId?: string; profile?: UserProfile; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = password.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Masukkan alamat email yang valid.' };
  }
  if (cleanPass.length < 6) {
    return { ok: false, error: 'Password minimal 6 karakter.' };
  }

  let client;
  try {
    client = requireSupabase();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Supabase belum tersedia.' };
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPass,
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Email atau password salah.' };
  }

  const { data: studentRow, error: stErr } = await client
    .from('students')
    .select(
      'id, auth_user_id, student_code, name, email, class_group, homeroom, account_status, gender, portrait_seed'
    )
    .eq('auth_user_id', data.user.id)
    .maybeSingle();

  if (stErr || !studentRow) {
    await client.auth.signOut();
    return {
      ok: false,
      error: 'Akun ini tidak terhubung ke profil siswa HelloSense.',
    };
  }

  return {
    ok: true,
    authUserId: data.user.id,
    profile: mapStudentRowToProfile(studentRow as StudentDbRow),
  };
}

export async function restoreStudentSession(): Promise<{
  authUserId: string;
  profile: UserProfile;
} | null> {
  if (!supabase) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: studentRow } = await supabase
    .from('students')
    .select(
      'id, auth_user_id, student_code, name, email, class_group, homeroom, account_status, gender, portrait_seed'
    )
    .eq('auth_user_id', session.user.id)
    .maybeSingle();

  if (!studentRow) {
    await supabase.auth.signOut();
    return null;
  }

  return {
    authUserId: session.user.id,
    profile: mapStudentRowToProfile(studentRow as StudentDbRow),
  };
}

export async function signOutStudent(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function sendStudentPasswordReset(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Masukkan alamat email yang valid.' };
  }
  const client = requireSupabase();
  const { error } = await client.auth.resetPasswordForEmail(cleanEmail);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchStudentPortalData(
  authUserId: string,
  studentId: string
): Promise<StudentPortalData> {
  const client = requireSupabase();

  const [studentRes, gateRes, attRes, leavesRes] = await Promise.all([
    client
      .from('students')
      .select(
      'id, auth_user_id, student_code, name, email, class_group, homeroom, account_status, gender, portrait_seed'
    )
      .eq('id', studentId)
      .single(),
    client.rpc('get_gate_status'),
    client
      .from('attendance')
      .select('attendance_date, presence, status, check_in_at, last_station, notes')
      .eq('student_id', studentId)
      .order('attendance_date', { ascending: false })
      .limit(120),
    client
      .from('leaves')
      .select(
        'id, leave_type, start_date, end_date, reason, attachment_name, attachment_url, approval_status, created_at'
      )
      .eq('student_id', studentId)
      .order('created_at', { ascending: false }),
  ]);

  if (studentRes.error) throw studentRes.error;
  if (gateRes.error) throw gateRes.error;
  if (attRes.error) throw attRes.error;
  if (leavesRes.error) throw leavesRes.error;

  const gateRows = (gateRes.data ?? []) as GateStatusRow[];
  const gateRow: GateStatusRow = gateRows[0] ?? {
    station_code: 'MAIN-A1',
    name: 'Main Gate QR A1',
    qr_mode: 'Dynamic 5s',
    status: 'Online',
    bell_start_min: 420,
    bell_grace_min: 0,
    alpha_cutoff_min: 720,
    bell_end_min: 900,
  };

  return {
    authUserId,
    profile: mapStudentRowToProfile(studentRes.data as StudentDbRow),
    policy: mapGateStatusToPolicy(gateRow),
    records: mapAttendanceRowsToRecords((attRes.data ?? []) as AttendanceDbRow[]),
    leaves: mapLeaveRowsToRequests((leavesRes.data ?? []) as LeaveDbRow[]),
  };
}

export async function submitQrScanRpc(parsed: ParsedQrPayload): Promise<{
  ok: boolean;
  status?: string;
  checkedInAt?: string;
  error?: string;
}> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('submit_scan', {
    p_student_code: null,
    p_qr_expires_at: parsed.expiresAt ?? null,
    p_qr_nonce: parsed.code || null,
    p_qr_signature: parsed.sig ?? null,
    p_scan_method: 'Mobile App',
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const res = (data ?? {}) as {
    ok?: boolean;
    result?: string;
    status?: string;
    checked_in_at?: string;
    error?: string;
  };

  if (!res.ok) {
    return {
      ok: false,
      error: res.error || res.result || 'Scan QR ditolak oleh server.',
    };
  }

  return {
    ok: true,
    status: res.status,
    checkedInAt: res.checked_in_at,
  };
}

function inferMimeType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic')) return 'image/heic';
  return 'image/jpeg';
}

export async function uploadLeaveAttachment(
  authUserId: string,
  uri: string,
  fileName?: string
): Promise<string> {
  const client = requireSupabase();
  const response = await fetch(uri);
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > 5 * 1024 * 1024) {
    throw new Error('Ukuran lampiran maksimal 5 MB.');
  }

  const safeName = (fileName || `lampiran-${Date.now()}.jpg`).replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${authUserId}/${Date.now()}-${safeName}`;
  const contentType = inferMimeType(safeName);

  const { error } = await client.storage
    .from('leave-attachments')
    .upload(objectPath, buffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Gagal mengunggah lampiran.');
  }

  return objectPath;
}

function formatShortDateRange(startDate: string, endDate: string): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: '2-digit',
    }).format(dt);
  };
  return startDate === endDate ? fmt(startDate) : `${fmt(startDate)} – ${fmt(endDate)}`;
}

export async function insertStudentLeave(input: {
  studentId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  attachmentName?: string;
  attachmentPath?: string;
}): Promise<void> {
  const client = requireSupabase();
  const startMs = Date.parse(input.startDate);
  const endMs = Date.parse(input.endDate);
  const days =
    !Number.isNaN(startMs) && !Number.isNaN(endMs)
      ? Math.max(1, Math.round((endMs - startMs) / 86400000) + 1)
      : 1;

  const { error } = await client.from('leaves').insert({
    student_id: input.studentId,
    leave_type: toSupabaseLeaveType(input.type),
    start_date: input.startDate,
    end_date: input.endDate,
    date_range_label: formatShortDateRange(input.startDate, input.endDate),
    days,
    reason: input.reason.trim(),
    attachment_name: input.attachmentName ?? null,
    attachment_url: input.attachmentPath ?? null,
    approval_status: 'Pending',
  });

  if (error) {
    throw new Error(error.message || 'Gagal menyimpan pengajuan izin.');
  }
}
