import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Missing Supabase server credentials' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized caller' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: callerStaff } = await adminClient
    .from('staff')
    .select('id, role, is_active')
    .eq('auth_user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (!callerStaff) {
    return jsonResponse({ error: 'Forbidden: active staff account required' }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const action = String(body.action ?? '');

  async function nextStudentCodeNumber(): Promise<number> {
    const { data: rows } = await adminClient.from('students').select('student_code');
    let maxCode = 2026110;
    for (const r of rows ?? []) {
      const m = String(r.student_code).match(/(\d+)$/);
      if (m) maxCode = Math.max(maxCode, Number(m[1]));
    }
    return maxCode + 1;
  }

  async function createOneStudent(
    input: {
      name: string;
      email: string;
      classGroup: string;
      homeroom?: string;
      guardianName?: string;
      guardianPhone?: string;
      allowedZones?: string[];
      password?: string;
    },
    codeNumber: number
  ) {
    const cleanName = String(input.name ?? '').trim();
    const cleanEmail = String(input.email ?? '').trim().toLowerCase();
    const cleanClass = String(input.classGroup ?? '').trim();
    if (!cleanName || !cleanEmail || !cleanClass) {
      throw new Error('Student name, email, and classGroup are required');
    }

    const password =
      typeof input.password === 'string' && input.password.trim().length >= 6
        ? input.password.trim()
        : generateTempPassword();

    const { data: authData, error: createAuthErr } = await adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      app_metadata: { role: 'student' },
      user_metadata: { full_name: cleanName },
    });

    if (createAuthErr || !authData.user) {
      throw new Error(createAuthErr?.message || `Failed to create auth user for ${cleanEmail}`);
    }

    const authUserId = authData.user.id;
    const studentCode = `STD${codeNumber}`;
    const portraitSeed = (codeNumber % 10) + 1;

    const { data: inserted, error: insertErr } = await adminClient
      .from('students')
      .insert({
        auth_user_id: authUserId,
        student_code: studentCode,
        name: cleanName,
        email: cleanEmail,
        class_group: cleanClass,
        homeroom: String(input.homeroom ?? cleanClass).trim(),
        guardian_name: input.guardianName?.trim() || null,
        guardian_phone: input.guardianPhone?.trim() || null,
        portrait_seed: portraitSeed,
        account_status: 'Active',
        allowed_zones: input.allowedZones?.length ? input.allowedZones : ['Main Gate'],
      })
      .select('id, student_code, name, email')
      .single();

    if (insertErr || !inserted) {
      await adminClient.auth.admin.deleteUser(authUserId);
      throw new Error(insertErr?.message || `Failed to insert student ${cleanEmail}`);
    }

    return {
      studentId: inserted.id,
      studentCode: inserted.student_code,
      temporaryPassword: input.password ? undefined : password,
    };
  }

  try {
    if (action === 'create_student') {
      const nextNum = await nextStudentCodeNumber();
      const created = await createOneStudent(body as Parameters<typeof createOneStudent>[0], nextNum);
      return jsonResponse(created, 200);
    }

    if (action === 'import_students') {
      const rows = Array.isArray(body.rows) ? body.rows.slice(0, 100) : [];
      if (rows.length === 0) {
        return jsonResponse({ error: 'No student rows provided' }, 400);
      }
      let nextNum = await nextStudentCodeNumber();
      const created: Array<{ studentId: string; studentCode: string }> = [];
      const errors: string[] = [];

      for (const row of rows) {
        try {
          const item = await createOneStudent(
            row as Parameters<typeof createOneStudent>[0],
            nextNum
          );
          created.push({ studentId: item.studentId, studentCode: item.studentCode });
          nextNum += 1;
        } catch (err) {
          errors.push(err instanceof Error ? err.message : 'Row import failed');
        }
      }
      return jsonResponse({ createdCount: created.length, created, errors }, 200);
    }

    if (action === 'reset_student_password') {
      const studentId = String(body.studentId ?? '');
      const newPassword = String(body.newPassword ?? '').trim();
      if (!studentId || newPassword.length < 6) {
        return jsonResponse({ error: 'studentId and password (min 6 chars) required' }, 400);
      }

      const { data: student, error: stErr } = await adminClient
        .from('students')
        .select('id, auth_user_id, email, name')
        .eq('id', studentId)
        .single();

      if (stErr || !student) {
        return jsonResponse({ error: 'Student not found' }, 404);
      }

      if (student.auth_user_id) {
        const { error: updErr } = await adminClient.auth.admin.updateUserById(
          student.auth_user_id,
          { password: newPassword }
        );
        if (updErr) return jsonResponse({ error: updErr.message }, 400);
      } else {
        const { data: authData, error: createErr } = await adminClient.auth.admin.createUser({
          email: student.email,
          password: newPassword,
          email_confirm: true,
          app_metadata: { role: 'student' },
          user_metadata: { full_name: student.name },
        });
        if (createErr || !authData.user) {
          return jsonResponse({ error: createErr?.message || 'Failed to provision auth user' }, 400);
        }
        await adminClient
          .from('students')
          .update({ auth_user_id: authData.user.id })
          .eq('id', student.id);
      }

      return jsonResponse({ ok: true }, 200);
    }

    if (action === 'delete_student') {
      const studentIds = Array.isArray(body.studentIds)
        ? body.studentIds.map(String)
        : body.studentId
        ? [String(body.studentId)]
        : [];
      if (studentIds.length === 0) {
        return jsonResponse({ error: 'studentId or studentIds required' }, 400);
      }

      const { data: targets } = await adminClient
        .from('students')
        .select('id, auth_user_id')
        .in('id', studentIds);

      const { error: delErr } = await adminClient.from('students').delete().in('id', studentIds);
      if (delErr) return jsonResponse({ error: delErr.message }, 400);

      for (const t of targets ?? []) {
        if (t.auth_user_id) {
          await adminClient.auth.admin.deleteUser(t.auth_user_id);
        }
      }
      return jsonResponse({ ok: true, deletedCount: (targets ?? []).length }, 200);
    }

    if (action === 'create_staff' || action === 'delete_staff') {
      if (callerStaff.role !== 'Admin' && callerStaff.role !== 'Coordinator') {
        return jsonResponse({ error: 'Only Admin or Coordinator can manage staff accounts' }, 403);
      }

      if (action === 'create_staff') {
        const name = String(body.name ?? '').trim();
        const email = String(body.email ?? '').trim().toLowerCase();
        const role = String(body.role ?? 'Coordinator').trim();
        const password = String(body.password ?? '').trim();
        if (!name || !email || password.length < 6) {
          return jsonResponse({ error: 'Name, email, and password (min 6 chars) are required' }, 400);
        }

        const { data: authData, error: authErr } = await adminClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          app_metadata: { role: role.toLowerCase() },
          user_metadata: { full_name: name },
        });
        if (authErr || !authData.user) {
          return jsonResponse({ error: authErr?.message || 'Failed to create staff auth user' }, 400);
        }

        const { data: staffRows } = await adminClient.from('staff').select('id');
        const portraitSeed = ((staffRows?.length ?? 0) % 10) + 1;

        const { data: inserted, error: insErr } = await adminClient
          .from('staff')
          .insert({
            auth_user_id: authData.user.id,
            name,
            email,
            role,
            portrait_seed: portraitSeed,
            is_active: true,
          })
          .select('id, name, email, role, portrait_seed')
          .single();

        if (insErr || !inserted) {
          await adminClient.auth.admin.deleteUser(authData.user.id);
          return jsonResponse({ error: insErr?.message || 'Failed to create staff row' }, 400);
        }

        return jsonResponse({
          id: inserted.id,
          name: inserted.name,
          email: inserted.email,
          role: inserted.role,
          portraitSeed: inserted.portrait_seed,
        });
      }

      // delete_staff
      const staffId = String(body.staffId ?? '');
      if (!staffId) return jsonResponse({ error: 'staffId required' }, 400);
      if (staffId === callerStaff.id) {
        return jsonResponse({ error: 'Cannot remove your own active staff account' }, 400);
      }

      const { data: allStaff } = await adminClient
        .from('staff')
        .select('id, role, auth_user_id, is_active')
        .eq('is_active', true);

      const target = (allStaff ?? []).find((s) => s.id === staffId);
      if (!target) return jsonResponse({ error: 'Staff member not found' }, 404);

      const remainingAdmins = (allStaff ?? []).filter(
        (s) => s.id !== staffId && s.role === 'Admin'
      );
      if (target.role === 'Admin' && remainingAdmins.length === 0) {
        return jsonResponse({ error: 'At least one active Admin account must remain' }, 400);
      }

      const { error: delStaffErr } = await adminClient.from('staff').delete().eq('id', staffId);
      if (delStaffErr) return jsonResponse({ error: delStaffErr.message }, 400);

      if (target.auth_user_id) {
        await adminClient.auth.admin.deleteUser(target.auth_user_id);
      }
      return jsonResponse({ ok: true }, 200);
    }

    return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unexpected server error' },
      400
    );
  }
});
