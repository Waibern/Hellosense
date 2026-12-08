import type { StaffMember, StaffRole, UserGender } from '../types/attendance.ts';
import { requireSupabase } from '../lib/supabase.ts';

async function invokeAdmin<T>(body: Record<string, unknown>): Promise<T> {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke<T & { error?: string }>('admin-manage-user', {
    body,
  });

  if (error) {
    let message = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const parsed = (await ctx.json()) as { error?: string };
        if (parsed?.error) message = parsed.error;
      } catch {
        // Ignore parse failure
      }
    }
    throw new Error(message || 'Admin request failed');
  }

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }

  return data as T;
}

export interface CreateStudentPayload {
  name: string;
  homeroom: string;
  classGroup: string;
  email: string;
  allowedZones: string[];
  guardianName?: string;
  guardianPhone?: string;
  password?: string;
  gender?: UserGender;
}

export async function createStudentAccount(
  input: CreateStudentPayload
): Promise<{ studentId: string; studentCode: string; temporaryPassword?: string }> {
  return invokeAdmin({
    action: 'create_student',
    ...input,
  });
}

export async function importStudentAccounts(
  rows: CreateStudentPayload[]
): Promise<{ createdCount: number; errors: string[] }> {
  return invokeAdmin({
    action: 'import_students',
    rows,
  });
}

export async function resetStudentPassword(
  studentId: string,
  newPassword: string
): Promise<void> {
  await invokeAdmin({
    action: 'reset_student_password',
    studentId,
    newPassword,
  });
}

export async function deleteStudentAccount(studentId: string): Promise<void> {
  await invokeAdmin({
    action: 'delete_student',
    studentId,
  });
}

export async function bulkDeleteStudentAccounts(studentIds: string[]): Promise<void> {
  if (!studentIds.length) return;
  await invokeAdmin({
    action: 'delete_student',
    studentIds,
  });
}

export async function createStaffAccount(input: {
  name: string;
  email: string;
  role: StaffRole;
  password: string;
  gender?: UserGender;
}): Promise<StaffMember> {
  return invokeAdmin<StaffMember>({
    action: 'create_staff',
    ...input,
  });
}

export async function deleteStaffAccount(staffId: string): Promise<void> {
  await invokeAdmin({
    action: 'delete_staff',
    staffId,
  });
}
