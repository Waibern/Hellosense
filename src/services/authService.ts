import type { StaffMember } from '../types/attendance.ts';
import { requireSupabase, supabase } from '../lib/supabase.ts';
import { mapStaffRow, type StaffDbRow } from '../lib/supabaseMappers.ts';

export function validateStaffProfile(
  row: StaffDbRow | null
): { ok: boolean; staff?: StaffMember; error?: string } {
  if (!row || row.is_active === false) {
    return {
      ok: false,
      error: 'This account is not an authorized active staff member.',
    };
  }
  return { ok: true, staff: mapStaffRow(row) };
}

export async function signInStaff(
  email: string,
  password: string
): Promise<{ ok: boolean; staff?: StaffMember; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = password.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Enter a valid school email address.' };
  }
  if (cleanPass.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  let client;
  try {
    client = requireSupabase();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Supabase unavailable' };
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPass,
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Invalid email or password.' };
  }

  const { data: staffRow, error: staffErr } = await client
    .from('staff')
    .select('id, auth_user_id, name, email, role, portrait_seed, gender, is_active')
    .eq('auth_user_id', data.user.id)
    .maybeSingle();

  if (staffErr) {
    await client.auth.signOut();
    return { ok: false, error: staffErr.message };
  }

  const check = validateStaffProfile(staffRow as StaffDbRow | null);
  if (!check.ok) {
    await client.auth.signOut();
    return check;
  }

  return check;
}

export async function restoreStaffSession(): Promise<StaffMember | null> {
  if (!supabase) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: staffRow } = await supabase
    .from('staff')
    .select('id, auth_user_id, name, email, role, portrait_seed, gender, is_active')
    .eq('auth_user_id', session.user.id)
    .maybeSingle();

  const check = validateStaffProfile(staffRow as StaffDbRow | null);
  if (!check.ok || !check.staff) {
    await supabase.auth.signOut();
    return null;
  }
  return check.staff;
}

export async function signOutStaff(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function sendStaffPasswordReset(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Enter a valid school email address.' };
  }
  const client = requireSupabase();
  const { error } = await client.auth.resetPasswordForEmail(cleanEmail);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
