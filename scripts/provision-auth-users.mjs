import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const defaultPassword = process.env.PROVISION_DEFAULT_PASSWORD;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

if (!defaultPassword || defaultPassword.length < 6) {
  console.error('Set PROVISION_DEFAULT_PASSWORD (min 6 characters) before running this script.');
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function listAllAuthUsers() {
  const byEmail = new Map();
  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    for (const u of data.users) {
      if (u.email) byEmail.set(u.email.toLowerCase(), u);
    }
    if (data.users.length < 200) break;
    page += 1;
  }
  return byEmail;
}

async function ensureAuthUser(byEmail, { email, name, role }) {
  const key = email.trim().toLowerCase();
  const existing = byEmail.get(key);
  if (existing) {
    await admin.auth.admin.updateUserById(existing.id, {
      app_metadata: { ...(existing.app_metadata ?? {}), role },
      user_metadata: { ...(existing.user_metadata ?? {}), full_name: name },
    });
    return { userId: existing.id, created: false };
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: key,
    password: defaultPassword,
    email_confirm: true,
    app_metadata: { role },
    user_metadata: { full_name: name },
  });
  if (error || !data.user) {
    throw new Error(`Failed to provision ${key}: ${error?.message ?? 'unknown error'}`);
  }
  byEmail.set(key, data.user);
  return { userId: data.user.id, created: true };
}

async function main() {
  const byEmail = await listAllAuthUsers();

  const { data: staffRows, error: staffErr } = await admin
    .from('staff')
    .select('id, name, email, role, auth_user_id');
  if (staffErr) throw staffErr;

  let staffLinked = 0;
  for (const row of staffRows ?? []) {
    const { userId } = await ensureAuthUser(byEmail, {
      email: row.email,
      name: row.name,
      role: row.role.toLowerCase(),
    });
    if (row.auth_user_id !== userId) {
      const { error } = await admin
        .from('staff')
        .update({ auth_user_id: userId })
        .eq('id', row.id);
      if (error) throw error;
      staffLinked += 1;
    }
  }

  const { data: studentRows, error: stdErr } = await admin
    .from('students')
    .select('id, name, email, auth_user_id');
  if (stdErr) throw stdErr;

  let studentsLinked = 0;
  for (const row of studentRows ?? []) {
    const { userId } = await ensureAuthUser(byEmail, {
      email: row.email,
      name: row.name,
      role: 'student',
    });
    if (row.auth_user_id !== userId) {
      const { error } = await admin
        .from('students')
        .update({ auth_user_id: userId })
        .eq('id', row.id);
      if (error) throw error;
      studentsLinked += 1;
    }
  }

  console.log(
    JSON.stringify({
      ok: true,
      staffTotal: staffRows?.length ?? 0,
      staffLinked,
      studentsTotal: studentRows?.length ?? 0,
      studentsLinked,
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
