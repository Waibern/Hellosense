# HelloSense Supabase Backend & Live Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and wire the live Supabase backend (PostgreSQL schema, RLS, Storage, Edge Functions, Realtime, and `pg_cron`), remove all demo/simulation features and offline mock storage from both the Web Staff Dashboard and Student Mobile App, and connect both clients end-to-end.

**Architecture:** Supabase serves as the single source of truth for authentication (`auth.users`), school data (`staff`, `students`, `classes`, `gate`, `scans`, `attendance`, `leaves`), private proof attachments (`leave-attachments` Storage bucket), and live updates (`supabase_realtime`). Privileged operations—dynamic HMAC-SHA256 gate QR minting (`mint-gate-qr`) and user account provisioning/password resets (`admin-manage-user`)—run exclusively in Supabase Edge Functions using `SUPABASE_SERVICE_ROLE_KEY`, while client mutations go through authenticated RLS policies and `SECURITY DEFINER` PostgreSQL RPCs. Both Web (`src/`) and Mobile (`mobile/src/`) eliminate all `localStorage`/`AsyncStorage` demo state, seed fallbacks, passwordless logins, and QR/Alpha simulators.

**Tech Stack:** Supabase (PostgreSQL, Auth, Edge Functions / Deno, Storage, Realtime, `pg_cron`), React 19 + TypeScript + Vite (`@supabase/supabase-js`), React Native + Expo (`@supabase/supabase-js`, `react-native-url-polyfill`, `@react-native-async-storage/async-storage`), Node 24 native test runner (`node --test`).

**Spec:** [BACKEND_DATABASE_PLAN.md](file:///Users/mymac/Projects/HireSense/Hellosense/BACKEND_DATABASE_PLAN.md)

## Global Constraints

- Supabase region target: Singapore (`ap-southeast-1`); school timezone default `'Asia/Jakarta'` (`WIB`), gate code `'MAIN-A1'`, bell start `420` (`07:00`), alpha cutoff `720` (`12:00`).
- Never bundle `SUPABASE_SERVICE_ROLE_KEY` or `gate.signing_secret` into Web (`VITE_*`) or Mobile (`EXPO_PUBLIC_*`) client code.
- Students MUST NOT have direct `SELECT` access to `public.gate` (read via `public.get_gate_status()` RPC only) and MUST NOT be able to mutate `gate` policy or other students' rows.
- Web must use `@supabase/supabase-js` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; Mobile must use `@supabase/supabase-js` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` plus `AsyncStorage` session persistence.
- Storage bucket `leave-attachments` must be private, max 5 MiB (`5242880` bytes), MIME allowlist `image/*` and `application/pdf`, with students restricted to their `<auth.uid()>/*` folder.
- Zero demo/simulation features may remain in production UI or context: no `QrScanModal`, no `simulateQrScan`, no `simulateAlphaToday`, no `resetDemoData`, no passwordless "Log in with School ID", no prefilled demo passwords, no `Akun Demo Siswa` prompt, and no synthetic historical attendance generators.
- Preserve existing UI/UX design tokens (`DESIGN.md`) and avoid adding unnecessary third-party test frameworks—use Node 24 `node --test` for unit tests and `tsc` / `vite build` for type/bundle verification.

## Review Focus

1. **`pgcrypto` schema resolution inside `submit_scan`**: In hosted Supabase, `pgcrypto` installs into the `extensions` schema, so `submit_scan` with `SET search_path = public` will fail at runtime calling `hmac(...)` unless `extensions` is included in `search_path` (fixed in Task 1).
2. **Stale/unsigned or missing-signature QR payloads**: When `gate.qr_mode <> 'Static Poster'`, scanning a static string, an expired `expires_at`, or a payload lacking `sig` must be rejected both client-side (`parseQrPayload`) and server-side (`submit_scan`) and logged as `Denied - Expired QR` (pinned in Task 1, Task 2, and Task 8).
3. **Auth-to-profile mismatch or cross-role login**: A student logging into the Web Staff Dashboard (or a non-staff / inactive staff / suspended student) must be rejected cleanly with `signOut()` and a clear error rather than loading an empty dashboard or crashing (pinned in Task 4 and Task 7).
4. **Orphaned Auth users on failed student/staff provisioning**: If `admin-manage-user` creates an `auth.users` record and the subsequent `public.students` or `public.staff` insert fails (e.g. duplicate email), the Edge Function must roll back by deleting the newly created `auth.users` row (pinned in Task 2).
5. **Private Storage attachment access**: `leaves.attachment_url` stores the Storage object path (not a public URL), so Web and Mobile must generate short-lived signed URLs via `createSignedUrl` and handle missing/non-path legacy values gracefully without throwing (pinned in Task 4 and Task 7).

---

## File Structure

### Supabase Backend (`supabase/` & `scripts/`)
- Create: `supabase/migrations/002_production_sync.sql` — fixes `submit_scan` `search_path`, adds `public.classes` table + RLS + atomic rename/delete RPCs, adds `bell_end_min` to `gate` + `get_gate_status()`, adds staff RPCs (`mark_student_attendance`, `notify_guardian`, `approve_recap`, `update_bell_schedule`), configures `leave-attachments` private Storage bucket + policies, and adds `classes` to `supabase_realtime`.
- Create: `supabase/migrations/003_pg_cron_mark_alpha.sql` — idempotently enables `pg_cron` and schedules `select public.mark_alpha();` for weekdays at `05:05 UTC` (`12:05 WIB`).
- Modify: `supabase/seed.sql` — add `public.classes` seed rows matching the 5 homeroom classes.
- Create: `supabase/functions/_shared/cors.ts` — shared CORS headers and JSON response helper for Edge Functions.
- Create: `supabase/functions/_shared/hmac.ts` — pure Web Crypto `signGatePayload` and `buildSignedQrObject` helpers.
- Create: `supabase/functions/mint-gate-qr/index.ts` — staff-authenticated Edge Function minting HMAC-SHA256 dynamic QR payloads from `public.gate`.
- Create: `supabase/functions/admin-manage-user/index.ts` — Admin/Coordinator Edge Function managing `auth.users` + `students`/`staff` provisioning, batch CSV import, password resets, and deletions.
- Create: `scripts/provision-auth-users.mjs` — idempotent CLI script linking seeded `public.staff` and `public.students` rows to real `auth.users` accounts via Service Role Key.
- Create: `tests/supabase-backend.test.mjs` — schema contract tests and Edge Function HMAC helper unit tests.

### Web Dashboard (`src/` & root)
- Modify: `package.json` — add `@supabase/supabase-js` dependency and `"test": "node --test tests/*.test.mjs"` script.
- Create: `.env.example` — document `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Create: `src/lib/supabase.ts` — strict Supabase browser client singleton.
- Create: `src/lib/supabaseMappers.ts` — pure mappers from Supabase rows/views to Web TypeScript types plus real trend/throughput calculators replacing static seed charts.
- Create: `tests/web-mappers.test.mjs` — unit tests for `supabaseMappers.ts`.
- Create: `src/services/authService.ts` — staff `signInWithPassword`, `signOut`, `resetPasswordForEmail`, `getActiveStaffProfile`.
- Create: `src/services/attendanceService.ts` — queries (`today_attendance`, historical `attendance`, `scans`, `leaves`, `gate`, `classes`, `staff`), RPC wrappers, and signed Storage URL helper.
- Create: `src/services/kioskService.ts` — `mintGateQr()` Edge Function client.
- Create: `src/services/adminService.ts` — `admin-manage-user` Edge Function client for student/staff creation, CSV import, password reset, and deletion.
- Modify: `src/context/AttendanceContext.tsx` — replace `localStorage`/seed state with live Supabase hydration, async mutations, and `supabase_realtime` subscriptions; remove `simulateQrScan`, `resetDemoData`, `setActiveStaffId`, `scanModalOpen`.
- Delete: `src/components/modals/QrScanModal.tsx` and `src/data/seedData.ts`.
- Modify: `src/App.tsx`, `src/components/layout/TopNav.tsx`, `src/pages/LoginPage.tsx`, `src/components/modals/SettingsModal.tsx` — remove demo auth/simulator triggers and connect live auth/settings.
- Modify: `src/pages/StationsPage.tsx`, `src/components/modals/QrKioskModal.tsx` — wire live `mint-gate-qr` polling and real-time scan feed; remove student scan simulator buttons and hardcoded chart arrays.
- Modify: `src/pages/AttendancePage.tsx`, `src/pages/AttendanceRecapPage.tsx`, `src/pages/EmployeesPage.tsx`, `src/pages/LeavesPage.tsx` — replace `buildHistoricalStudentsForDate` and `simulateQrScan` with live Supabase historical queries; wire signed leave attachment links.
- Modify: `src/components/students/RosterSpotlightCard.tsx`, `src/components/modals/EmployeeDetailModal.tsx`, `src/components/modals/AddEmployeeModal.tsx`, `src/components/modals/ImportStudentsModal.tsx`, `src/components/modals/AddLeaveModal.tsx`, `src/components/charts/AvgCheckInChart.tsx`, `src/components/charts/OnTimeSparkline.tsx` — remove all demo defaults/simulators and wire real data & Edge Functions.

### Mobile Student App (`mobile/`)
- Modify: `mobile/package.json` — add `@supabase/supabase-js` and `react-native-url-polyfill`.
- Create: `mobile/.env.example` — document `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- Create: `mobile/src/lib/supabase.ts` — Supabase Expo client configured with `AsyncStorage` session persistence.
- Create: `mobile/src/lib/supabaseMappers.ts` — pure mappers (`mapStudentRowToProfile`, `mapAttendanceRowsToRecords`, `mapLeaveRowsToRequests`, `mapGateStatusToPolicy`, `buildStudentNotifications`).
- Create: `mobile/src/lib/__tests__/supabase-mappers.test.ts` — unit tests for mobile mappers.
- Create: `mobile/src/services/studentService.ts` — student Auth, `get_gate_status()`, `submit_scan()` RPC, Storage upload to `leave-attachments`, and `leaves` insert.
- Modify: `mobile/src/context/AttendanceContext.tsx` — connect to Supabase Auth, live data, Realtime channel, and remove `AsyncStorage` mock persistence, `DEMO_USER`, `DEMO_ARTICLES`, `simulateAlphaToday`, `resetDemoData`, `updatePolicy`.
- Modify: `mobile/src/app/(auth)/login.tsx`, `mobile/src/app/scanner.tsx`, `mobile/src/app/(tabs)/profil.tsx`, `mobile/src/app/izin-sakit.tsx`, `mobile/src/app/_layout.tsx`, `mobile/src/types/attendance.ts` — remove demo credentials, QR simulator sheet, alpha/reset test tools, and unused `artikel` demo routes.
- Delete: `mobile/src/data/seed.ts`, `mobile/src/app/artikel/index.tsx`, `mobile/src/app/artikel/[id].tsx`.

---

### Task 1: Database Migration `002_production_sync.sql`, `pg_cron`, Seed Classes & Schema Tests

**Files:**
- Create: `supabase/migrations/002_production_sync.sql`
- Create: `supabase/migrations/003_pg_cron_mark_alpha.sql`
- Modify: `supabase/seed.sql`
- Create: `tests/supabase-backend.test.mjs`

**Interfaces:**
- Produces SQL tables/columns: `public.classes(id, name, short_label, homeroom_teacher, room, created_at, updated_at)`, `public.gate.bell_end_min`
- Produces SQL RPCs:
  - `public.get_gate_status()` (now also includes `bell_end_min int`)
  - `public.submit_scan(p_student_code text, p_qr_expires_at timestamptz, p_qr_nonce text, p_qr_signature text, p_scan_method text)` (fixed `search_path = public, extensions` + enforces non-empty signature when `qr_mode <> 'Static Poster'`)
  - `public.rename_class(p_class_id uuid, p_name text, p_short_label text, p_teacher text, p_room text) returns void`
  - `public.delete_class_and_reassign(p_class_id uuid, p_reassign_to text) returns int`
  - `public.mark_student_attendance(p_student_ids uuid[], p_status text, p_custom_note text default null) returns int`
  - `public.notify_guardian(p_student_id uuid, p_note_override text default null) returns timestamptz`
  - `public.approve_recap(p_student_ids uuid[]) returns int`
  - `public.update_bell_schedule(p_bell_start_min int, p_bell_grace_min int, p_alpha_cutoff_min int, p_recalculate_today boolean default true) returns void`
- Produces Storage bucket: `leave-attachments` (private, 5 MiB, `image/*` & `application/pdf`)

- [ ] **Step 1: Write the failing schema contract test**

Create `tests/supabase-backend.test.mjs`:
```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

test('002_production_sync.sql fixes submit_scan search_path, adds classes, RPCs, and Storage policies', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/002_production_sync.sql'),
    'utf8'
  );
  assert.match(sql, /create table if not exists public\.classes/i);
  assert.match(sql, /set search_path = public, extensions/i);
  assert.match(sql, /create or replace function public\.rename_class/i);
  assert.match(sql, /create or replace function public\.delete_class_and_reassign/i);
  assert.match(sql, /create or replace function public\.mark_student_attendance/i);
  assert.match(sql, /create or replace function public\.notify_guardian/i);
  assert.match(sql, /create or replace function public\.approve_recap/i);
  assert.match(sql, /create or replace function public\.update_bell_schedule/i);
  assert.match(sql, /insert into storage\.buckets/i);
  assert.match(sql, /'leave-attachments'/);
  assert.match(sql, /alter publication supabase_realtime add table public\.classes/i);
});

test('003_pg_cron_mark_alpha.sql schedules daily mark_alpha cron job safely', () => {
  const cronSql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/003_pg_cron_mark_alpha.sql'),
    'utf8'
  );
  assert.match(cronSql, /cron\.schedule/i);
  assert.match(cronSql, /mark_alpha\(\)/i);
  assert.match(cronSql, /5 5 \* \* 1-5/);
});

test('seed.sql seeds public.classes matching the 5 school classes', () => {
  const seed = fs.readFileSync(path.join(ROOT, 'supabase/seed.sql'), 'utf8');
  assert.match(seed, /insert into public\.classes/i);
  assert.match(seed, /Grade 12 · Science/);
  assert.match(seed, /Grade 10 · Science/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/supabase-backend.test.mjs`
Expected: FAIL with `ENOENT: no such file or directory, open '.../supabase/migrations/002_production_sync.sql'`

- [ ] **Step 3: Write `supabase/migrations/002_production_sync.sql`**

Include:
1. `alter table public.gate add column if not exists bell_end_min int not null default 900;`
2. Recreate `public.get_gate_status()` with `drop function if exists public.get_gate_status();` so the return table includes `bell_end_min int`.
3. Create `public.classes` (`id uuid primary key default gen_random_uuid()`, `name text not null unique`, `short_label text not null`, `homeroom_teacher text not null default 'Homeroom Teacher'`, `room text not null default 'Room TBD'`, `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`), attach `trg_classes_updated_at`, enable RLS with `staff_all_classes` (`public.is_staff()`) and `authenticated_read_classes` (`auth.uid() is not null`), and `alter publication supabase_realtime add table public.classes;`, `alter publication supabase_realtime add table public.gate;`, `alter publication supabase_realtime add table public.students;`.
4. Recreate `public.submit_scan(...)` with `set search_path = public, extensions` so `hmac(...)` resolves in Supabase, and also ensure when `v_gate.qr_mode <> 'Static Poster'`, `p_qr_signature` is strictly validated even if called by staff (unless `p_qr_signature is null and v_is_staff` for manual kiosk tests—actually remove staff signature bypass when `p_qr_signature` is passed, and keep `v_is_staff` only for roll-call via `mark_student_attendance`).
5. Implement `public.rename_class`, `public.delete_class_and_reassign` (raises if `count(*) <= 1` in `classes`, updates `students.class_group` & `students.homeroom` atomically before deleting), `public.mark_student_attendance` (upserts today's `attendance` row for each `student_id` in `p_student_ids`), `public.notify_guardian` (upserts today's `attendance` row setting `parent_notified_at = now()` and appending `'Guardian notified'` to `notes`), `public.approve_recap` (updates `recap_status = 'Approved'`, `approved_by`, `approved_at` for today), and `public.update_bell_schedule` (updates `public.gate` `id = 1` and optionally recalculates today's `Punctual` / `Late Check-in` rows). Grant `execute` on all new RPCs to `authenticated`.
6. Create private bucket `leave-attachments` (`public = false`, `file_size_limit = 5242880`, `allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','application/pdf']`) with `on conflict (id) do update` and `storage.objects` policies allowing students to `insert`/`select` inside `(storage.foldername(name))[1] = auth.uid()::text` and staff (`public.is_staff()`) to `select`/`insert`/`delete` in `bucket_id = 'leave-attachments'`.

- [ ] **Step 4: Write `supabase/migrations/003_pg_cron_mark_alpha.sql` and update `supabase/seed.sql`**

In `003_pg_cron_mark_alpha.sql`:
```sql
do $$
begin
  create extension if not exists pg_cron with schema extensions;
  perform cron.unschedule('hellosense-daily-mark-alpha');
exception
  when others then null;
end $$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'hellosense-daily-mark-alpha',
      '5 5 * * 1-5',
      'select public.mark_alpha();'
    );
  end if;
end $$;
```
In `supabase/seed.sql`, insert the 5 classes (`Grade 12 · Science`, `Grade 11 · Science`, `Grade 11 · Arts`, `Grade 10 · Science`, `Grade 12 · Social`) with `on conflict (name) do nothing;`.

- [ ] **Step 5: Run test to verify it passes and commit**

Run: `node --test tests/supabase-backend.test.mjs`
Expected: PASS (3/3)

```bash
git add supabase/migrations/002_production_sync.sql supabase/migrations/003_pg_cron_mark_alpha.sql supabase/seed.sql tests/supabase-backend.test.mjs
git commit -m "feat(db): add classes, staff RPCs, storage bucket, pg_cron, and submit_scan search_path fix"
```

---

### Task 2: Supabase Edge Functions (`mint-gate-qr` & `admin-manage-user`) + Auth Provisioning Script

**Files:**
- Create: `supabase/functions/_shared/cors.ts`
- Create: `supabase/functions/_shared/hmac.ts`
- Create: `supabase/functions/mint-gate-qr/index.ts`
- Create: `supabase/functions/admin-manage-user/index.ts`
- Create: `scripts/provision-auth-users.mjs`
- Modify: `tests/supabase-backend.test.mjs`

**Interfaces:**
- Produces in `supabase/functions/_shared/hmac.ts`:
  - `generateNonce(prefix?: string): string`
  - `signGateToken(secret: string, stationCode: string, nonce: string, expiresAtIso: string): Promise<string>` (lowercase hex HMAC-SHA256 of `${stationCode}|${nonce}|${Math.floor(Date.parse(expiresAtIso) / 1000)}`)
  - `buildSignedQrPayload(params: { stationCode: string; location: string; refreshIntervalSec: number; secret: string; nowMs?: number }): Promise<{ app: 'hellosense'; station_id: 'st-a1'; station_code: string; location: string; token: string; expires_at: string; sig: string }>`
- Produces Edge Function endpoints:
  - `POST /functions/v1/mint-gate-qr` -> returns signed QR JSON (`200`), or `401`/`403` for non-staff, or `409` if gate is `Offline`.
  - `POST /functions/v1/admin-manage-user` with JSON `{ action: 'create_student' | 'import_students' | 'reset_student_password' | 'delete_student' | 'create_staff' | 'delete_staff', ... }`.

- [ ] **Step 1: Append failing unit tests for HMAC signing & Edge Function contracts to `tests/supabase-backend.test.mjs`**

```js
import { signGateToken, buildSignedQrPayload } from '../supabase/functions/_shared/hmac.ts';

test('signGateToken matches PostgreSQL hmac(station_code|nonce|unix_exp, secret, sha256) hex contract', async () => {
  const sig = await signGateToken(
    'test-secret',
    'MAIN-A1',
    'HS-123456',
    '2026-12-08T01:00:05.000Z'
  );
  assert.equal(sig.length, 64);
  assert.match(sig, /^[0-9a-f]{64}$/);
  // Deterministic output for identical inputs
  const sig2 = await signGateToken(
    'test-secret',
    'MAIN-A1',
    'HS-123456',
    '2026-12-08T01:00:05.000Z'
  );
  assert.equal(sig, sig2);
});

test('buildSignedQrPayload computes expires_at aligned to refreshIntervalSec and embeds sig', async () => {
  const payload = await buildSignedQrPayload({
    stationCode: 'MAIN-A1',
    location: 'Main Gate QR A1',
    refreshIntervalSec: 5,
    secret: 'test-secret',
    nowMs: 1796691600000,
  });
  assert.equal(payload.app, 'hellosense');
  assert.equal(payload.station_id, 'st-a1');
  assert.equal(payload.station_code, 'MAIN-A1');
  assert.equal(Date.parse(payload.expires_at), 1796691605000);
  assert.equal(payload.sig.length, 64);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/supabase-backend.test.mjs`
Expected: FAIL with `Cannot find module '.../supabase/functions/_shared/hmac.ts'`

- [ ] **Step 3: Implement `_shared/cors.ts`, `_shared/hmac.ts`, `mint-gate-qr/index.ts`, `admin-manage-user/index.ts`, and `scripts/provision-auth-users.mjs`**

Key details:
- `supabase/functions/_shared/cors.ts`: export `corsHeaders` (`Access-Control-Allow-Origin: '*'`, `Access-Control-Allow-Headers: 'authorization, x-client-info, apikey, content-type'`, `Access-Control-Allow-Methods: 'POST, OPTIONS'`) and `jsonResponse(body: unknown, status = 200)`.
- `supabase/functions/_shared/hmac.ts`: use `crypto.subtle.importKey` + `crypto.subtle.sign('HMAC', ...)` on `${stationCode}|${nonce}|${Math.floor(Date.parse(expiresAtIso) / 1000)}` (which matches `001_init.sql` line 514 `extract(epoch from p_qr_expires_at)::bigint::text`!).
- `supabase/functions/mint-gate-qr/index.ts`:
  - Handle `OPTIONS` preflight.
  - Validate `Authorization` bearer token via `supabaseUser.auth.getUser()`, then verify active `public.staff` record via `supabaseAdmin` (`is_active = true`).
  - Fetch `public.gate` (`id = 1`). If `status === 'Offline'`, return `409` JSON error.
  - Compute `ttl = gate.qr_mode === 'Static Poster' ? 86400 : Math.max(5, gate.refresh_interval_sec || 5)`, build signed payload with `buildSignedQrPayload(...)`, return `200`.
- `supabase/functions/admin-manage-user/index.ts`:
  - Authenticate caller and verify `public.staff` active row (`role` in `['Admin', 'Coordinator']`).
  - Use `supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)`.
  - For `create_student`: require `name`, `email`, `classGroup`; generate sequential `STD<year><seq>` code; generate temp password if not supplied (min 8 chars); call `auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: 'student' } })`; insert into `public.students` with `auth_user_id`; on DB error, call `auth.admin.deleteUser(user.id)` before returning `400`!
  - For `import_students`: loop rows (cap 100), create Auth user + `students` row with rollback per row, collect `{ created, errors }`.
  - For `reset_student_password`: validate `password.length >= 6`, look up `students.auth_user_id` (if null, create Auth user and link it; otherwise `auth.admin.updateUserById(auth_user_id, { password })`).
  - For `delete_student`: delete `students` row and `auth.admin.deleteUser` if `auth_user_id` existed.
  - For `create_staff`: require `name`, `email`, `role`, `password` (`>= 6`); create Auth user with `app_metadata: { role: role.toLowerCase() }`, insert into `public.staff` (with rollback on DB error).
  - For `delete_staff`: prevent deleting caller's own `staff.id` or deleting the last active `Admin`; delete `public.staff` and `auth.admin.deleteUser`.
- `scripts/provision-auth-users.mjs`: reads `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PROVISION_DEFAULT_PASSWORD` (required env vars — no hardcoded secret fallback in repo? Wait: require `PROVISION_DEFAULT_PASSWORD` from env, minimum 8 chars, e.g. documented in `.env.example` or CLI usage!), lists existing `auth.users` by email, creates missing Auth accounts for rows in `public.staff` and `public.students` where `auth_user_id is null`, sets `app_metadata.role`, and updates `auth_user_id`.

- [ ] **Step 4: Run test to verify it passes and commit**

Run: `node --test tests/supabase-backend.test.mjs`
Expected: PASS (5/5)

```bash
git add supabase/functions scripts/provision-auth-users.mjs tests/supabase-backend.test.mjs
git commit -m "feat(edge): add mint-gate-qr, admin-manage-user, and auth provisioning script"
```

---

### Task 3: Web Supabase Client, Environment Contract & Pure Mappers

**Files:**
- Modify: `package.json`
- Create: `.env.example`
- Create: `src/lib/supabase.ts`
- Create: `src/lib/supabaseMappers.ts`
- Create: `tests/web-mappers.test.mjs`

**Interfaces:**
- Produces in `src/lib/supabase.ts`:
  - `export const supabase: SupabaseClient`
  - `export const isSupabaseConfigured: boolean` (checks `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`; throws descriptive error on auth/data calls if missing)
- Produces in `src/lib/supabaseMappers.ts`:
  - `mapTodayAttendanceRow(row: TodayAttendanceDbRow, gateName?: string): Student`
  - `mapScanRow(row: ScanDbRow): QrScanEvent`
  - `mapLeaveRow(row: LeaveJoinedDbRow): LeaveRequest`
  - `mapGateRow(row: GateDbRow, scansToday: number, successRate?: number): QrStation`
  - `mapGateToBellSchedule(row: Pick<GateDbRow, 'bell_start_min' | 'bell_grace_min' | 'alpha_cutoff_min'>): BellSchedule`
  - `mapClassRow(row: ClassDbRow): SchoolClass`
  - `mapStaffRow(row: StaffDbRow): StaffMember`
  - `computeGateThroughputSeries(events: QrScanEvent[]): Array<{ hour: string; scans: number }>`
  - `computeMonthlyCheckInTrends(historyRows: AttendanceHistoryDbRow[], range: '6m' | '30d'): MonthlyTrendPoint[]`
  - `computeWeekdayOnTimeRates(historyRows: AttendanceHistoryDbRow[]): WeekdayRatePoint[]`

- [ ] **Step 1: Install `@supabase/supabase-js` in root and write failing mapper tests**

Run: `npm install @supabase/supabase-js`

Create `tests/web-mappers.test.mjs`:
```js
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeGateThroughputSeries,
  computeMonthlyCheckInTrends,
  computeWeekdayOnTimeRates,
  mapLeaveRow,
  mapScanRow,
  mapTodayAttendanceRow,
} from '../src/lib/supabaseMappers.ts';

test('mapTodayAttendanceRow converts Supabase today_attendance view row to Web Student', () => {
  const mapped = mapTodayAttendanceRow({
    id: 'uuid-1',
    student_code: 'STD2026101',
    name: 'Maria Moore',
    homeroom: 'Grade 12 · Science',
    class_group: 'Grade 12 · Science',
    email: 'maria.moore@school.edu',
    guardian_name: 'Linda Moore',
    guardian_phone: '(555) 201-4812',
    portrait_seed: 1,
    account_status: 'Active',
    allowed_zones: ['Main Gate'],
    presence: 'Check-In',
    check_in_at: '2026-12-08T00:12:00.000Z',
    status: 'Late Check-in',
    notes: 'Arrived 12 mins late',
    last_station: 'Main Gate QR A1',
    recap_status: 'QR Verified',
    parent_notified_at: null,
    present_days: 10,
    late_count_month: 2,
  });
  assert.equal(mapped.id, 'uuid-1');
  assert.equal(mapped.studentCode, 'STD2026101');
  assert.equal(mapped.presence, 'Check-In');
  assert.equal(mapped.status, 'Late Check-in');
  assert.match(mapped.checkInTime, /^\d{2}:\d{2}\s(AM|PM)$/);
});

test('mapScanRow and mapLeaveRow normalize nullables and date ranges', () => {
  const scan = mapScanRow({
    id: 'sc-1',
    student_id: null,
    scanned_student_code: 'UNKNOWN',
    student_name: 'Expired QR Screenshot',
    station_code: 'MAIN-A1',
    station_name: 'Main Gate QR A1',
    zone: 'Main Gate',
    direction: 'Denied',
    scan_method: 'Mobile App',
    result: 'Denied - Expired QR',
    scanned_at: '2026-12-08T00:14:00.000Z',
  });
  assert.equal(scan.stationId, 'st-a1');
  assert.equal(scan.result, 'Denied - Expired QR');

  const leave = mapLeaveRow({
    id: 'lv-1',
    student_id: 'uuid-2',
    leave_type: 'Sick Leave',
    start_date: '2026-12-06',
    end_date: '2026-12-08',
    date_range_label: 'Dec 06 – Dec 08',
    days: 3,
    reason: 'Fever',
    attachment_name: 'note.pdf',
    attachment_url: 'auth-uid/note.pdf',
    approval_status: 'Pending',
    students: {
      name: 'Stephen Wong',
      student_code: 'STD2026102',
      homeroom: 'Grade 11 · Science',
      class_group: 'Grade 11 · Science',
      portrait_seed: 2,
    },
  });
  assert.equal(leave.studentName, 'Stephen Wong');
  assert.equal(leave.attachmentUrl, 'auth-uid/note.pdf');
});

test('chart aggregators return non-empty fallback-free structured buckets from historical attendance', () => {
  const throughput = computeGateThroughputSeries([]);
  assert.equal(throughput.length, 7);
  assert.equal(throughput.reduce((s, x) => s + x.scans, 0), 0);

  const trends = computeMonthlyCheckInTrends([], '6m');
  assert.equal(Array.isArray(trends), true);

  const weekday = computeWeekdayOnTimeRates([
    { attendance_date: '2026-12-07', presence: 'Check-In', status: 'Punctual', check_in_at: '2026-12-06T23:50:00.000Z' },
  ]);
  assert.equal(weekday.length, 7);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/web-mappers.test.mjs`
Expected: FAIL with `Cannot find module '.../src/lib/supabaseMappers.ts'`

- [ ] **Step 3: Create `.env.example`, `src/lib/supabase.ts`, and `src/lib/supabaseMappers.ts`**

- `.env.example`:
  ```env
  VITE_SUPABASE_URL=https://your-project-ref.supabase.co
  VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
  ```
- `src/lib/supabase.ts`: read `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY`; create client with `createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })` when configured, or throw a clear error via `requireSupabase()` when unconfigured.
- `src/lib/supabaseMappers.ts`: implement pure mappers formatting timestamps in `'Asia/Jakarta'` (`Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: true })`) so server timestamps always render accurately regardless of viewer browser timezone!
- Update `package.json` `"scripts"` to add `"test": "node --test tests/*.test.mjs"`.

- [ ] **Step 4: Run test to verify it passes and commit**

Run: `node --test tests/web-mappers.test.mjs`
Expected: PASS (3/3)

```bash
git add package.json package-lock.json .env.example src/lib/supabase.ts src/lib/supabaseMappers.ts tests/web-mappers.test.mjs
git commit -m "feat(web): add Supabase client, env example, and tested data mappers"
```

---

### Task 4: Web Services Layer (`authService`, `attendanceService`, `kioskService`, `adminService`)

**Files:**
- Create: `src/services/authService.ts`
- Create: `src/services/attendanceService.ts`
- Create: `src/services/kioskService.ts`
- Create: `src/services/adminService.ts`
- Create: `tests/web-services.test.mjs`

**Interfaces:**
- `authService.ts`:
  - `signInStaff(email: string, password: string): Promise<{ ok: boolean; staff?: StaffMember; error?: string }>`
  - `signOutStaff(): Promise<void>`
  - `sendStaffPasswordReset(email: string): Promise<{ ok: boolean; error?: string }>`
  - `restoreStaffSession(): Promise<StaffMember | null>`
- `attendanceService.ts`:
  - `fetchDashboardBootstrap(): Promise<{ students: Student[]; classes: SchoolClass[]; station: QrStation; bellSchedule: BellSchedule; events: QrScanEvent[]; leaveRequests: LeaveRequest[]; staff: StaffMember[]; historyRows: AttendanceHistoryDbRow[] }>`
  - `fetchAttendanceForDate(dateKey: string, students: Student[]): Promise<Student[]>`
  - `fetchAttendanceRange(fromKey: string, toKey: string): Promise<AttendanceHistoryDbRow[]>`
  - `markStudentAttendanceRpc(studentIds: string[], status: AttendanceStatus, customNote?: string): Promise<void>`
  - `notifyGuardianRpc(studentId: string, noteOverride?: string): Promise<string>`
  - `approveRecapRpc(studentIds: string[]): Promise<void>`
  - `updateBellScheduleRpc(next: BellSchedule, recalculateToday: boolean): Promise<void>`
  - `updateGateSettings(updates: Partial<{ status: QrStation['status']; qr_mode: QrStation['qrMode']; refresh_interval_sec: number; name: string; zone: string; location: string }>): Promise<void>`
  - `updateStudentRecord(studentId: string, updates: EditableStudentFields): Promise<void>`
  - `bulkUpdateStudentsRecord(studentIds: string[], updates: { classGroup?: string; homeroom?: string; accountStatus?: Student['accountStatus'] }): Promise<void>`
  - `createClassRecord(input: { name: string; shortLabel: string; homeroomTeacher: string; room: string }): Promise<SchoolClass>`
  - `renameClassRpc(classId: string, updates: { name: string; shortLabel: string; homeroomTeacher: string; room: string }): Promise<void>`
  - `deleteClassRpc(classId: string, reassignTo?: string): Promise<number>`
  - `createLeaveRecord(input: { studentId: string; leaveType: LeaveRequest['leaveType']; startDate: string; endDate: string; dateRange: string; days: number; reason: string; autoApprove: boolean }): Promise<void>`
  - `reviewLeaveRpc(leaveId: string, decision: 'Approved' | 'Declined'): Promise<void>`
  - `deleteLeaveRecord(leaveId: string): Promise<void>`
  - `getSignedLeaveAttachmentUrl(path: string): Promise<string | null>`
- `kioskService.ts`:
  - `mintGateQrPayload(): Promise<SignedGateQrPayload>`
- `adminService.ts`:
  - `invokeAdminAction<T>(payload: Record<string, unknown>): Promise<T>`
  - `createStudentAccount(input: AddStudentInput & { password?: string }): Promise<{ studentId: string; studentCode: string; temporaryPassword?: string }>`
  - `importStudentAccounts(rows: AddStudentInput[]): Promise<{ createdCount: number; errors: string[] }>`
  - `resetStudentPassword(studentId: string, newPassword: string): Promise<void>`
  - `deleteStudentAccount(studentId: string): Promise<void>`
  - `bulkDeleteStudentAccounts(studentIds: string[]): Promise<void>`
  - `createStaffAccount(input: AddStaffInput & { password: string }): Promise<StaffMember>`
  - `deleteStaffAccount(staffId: string): Promise<void>`

- [ ] **Step 1: Write failing unit tests for service helpers (signed attachment guard & role check) in `tests/web-services.test.mjs`**

Test the pure validation/helper exports:
- `extractStoragePath('https://.../leave-attachments/abc/note.pdf')` vs `'abc/note.pdf'` -> returns `'abc/note.pdf'` or `null` if invalid/empty.
- `validateStaffRecord(staffRow)` -> rejects `null` or `is_active: false` with `'This account is not an authorized active staff member.'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/web-services.test.mjs`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/services/authService.ts`, `src/services/attendanceService.ts`, `src/services/kioskService.ts`, and `src/services/adminService.ts`**

Ensure:
- `authService.ts`: after `signInWithPassword`, queries `public.staff` (`auth_user_id = data.user.id`, `is_active = true`). If not found, immediately calls `supabase.auth.signOut()` and returns `{ ok: false, error: 'This account is not an authorized active staff member.' }`.
- `attendanceService.ts`: `getSignedLeaveAttachmentUrl` checks `if (!path) return null;` and if `path.startsWith('http')` extracts object path after `/leave-attachments/` or returns `path` directly; calls `supabase.storage.from('leave-attachments').createSignedUrl(cleanPath, 300)` and handles errors by returning `null` without throwing.
- `adminService.ts`: calls `supabase.functions.invoke('admin-manage-user', { body: payload })`, extracts server error message from `error.context` or `data.error` cleanly.
- `kioskService.ts`: calls `supabase.functions.invoke('mint-gate-qr', { body: {} })`.

- [ ] **Step 4: Run test to verify it passes and commit**

Run: `node --test tests/web-services.test.mjs`
Expected: PASS

```bash
git add src/services tests/web-services.test.mjs
git commit -m "feat(web): add Supabase auth, attendance, kiosk, and admin services"
```

---

### Task 5: Connect Web `AttendanceContext`, Auth (`LoginPage`), Settings & Remove `QrScanModal` / `seedData`

**Files:**
- Modify: `src/context/AttendanceContext.tsx`
- Delete: `src/components/modals/QrScanModal.tsx`
- Delete: `src/data/seedData.ts`
- Modify: `src/App.tsx`
- Modify: `src/components/layout/TopNav.tsx`
- Modify: `src/pages/LoginPage.tsx`
- Modify: `src/components/modals/SettingsModal.tsx`

**Interfaces:**
- Consumes: `authService.ts`, `attendanceService.ts`, `adminService.ts`
- Produces in `src/context/AttendanceContext.tsx`:
  - `authLoading: boolean`, `dataLoading: boolean`
  - `loginStaff(email: string, password: string): Promise<{ ok: boolean; error?: string }>`
  - `logoutStaff(): Promise<void>`
  - `sendPasswordReset(email: string): Promise<{ ok: boolean; error?: string }>`
  - `historyRows: AttendanceHistoryDbRow[]`
  - `refreshAll(): Promise<void>`
  - Removed from context: `simulateQrScan`, `resetDemoData`, `setActiveStaffId`, `scanModalOpen`, `setScanModalOpen`

- [ ] **Step 1: Refactor `src/context/AttendanceContext.tsx` to live Supabase + Realtime**

- Remove all imports from `@/data/seedData` and remove `STORAGE_KEY`, `LEGACY_STORAGE_KEY`, `AUTH_STORAGE_KEY`.
- On mount, run `restoreStaffSession()` and subscribe to `supabase.auth.onAuthStateChange`.
- When authenticated, call `fetchDashboardBootstrap()`, populate `students`, `classes`, `stations` (`[station]`), `events`, `leaveRequests`, `bellSchedule`, `staff`, `activeStaff`, `historyRows`.
- Subscribe to `supabase.channel('hellosense-staff-live')` listening to `postgres_changes` (`*` on `public.scans`, `public.attendance`, `public.leaves`, `public.gate`, `public.students`, `public.classes`), debouncing refreshes (e.g., `250ms` timer) and incrementing `unreadAlertsCount` on `INSERT` into `public.scans`.
- Convert all mutators (`addStudent`, `importStudentsBatch`, `updateStudent`, `deleteStudent`, `bulkDeleteStudents`, `bulkUpdateStudents`, `markStudentAttendance`, `bulkMarkAttendance`, `notifyGuardian`, `addClass`, `updateClass`, `deleteClass`, `setStudentPassword`, `updateStation`, `toggleStationStatus`, `setStationMode`, `setStationQrMode`, `setStationRefreshInterval`, `setAllStationsStatus`, `addLeaveRequest`, `updateLeaveStatus`, `approveAllPendingLeaves`, `deleteLeaveRequest`, `updateBellSchedule`, `approveRecap`, `approveAllVerifiedRecaps`, `addStaff`, `removeStaff`) to async Supabase/Edge Function calls followed by `refreshAll()` and `toast.success` / `toast.error`.

- [ ] **Step 2: Delete `src/components/modals/QrScanModal.tsx` & `src/data/seedData.ts`, and update `src/App.tsx`, `src/components/layout/TopNav.tsx`, `src/pages/LoginPage.tsx`, `src/components/modals/SettingsModal.tsx`**

- `src/App.tsx`: remove `QrScanModal` import and JSX; show a clean centered loading spinner while `authLoading` is true before deciding between `<LoginPage />` and `<PageRouter />`.
- `src/components/layout/TopNav.tsx`: remove desktop `"Simulate QR Check-In Scan"` button and mobile drawer `"Simulate QR Scan"` button (`setScanModalOpen`). Keep `"QR Kiosk Display"` button!
- `src/pages/LoginPage.tsx`:
  - Initialize `email` and `password` to `''` (no hardcoded demo credentials!).
  - Remove `schoolIdOpen` state and `"Log in with School ID"` button + dialog + `OR` divider (passwordless demo bypass).
  - Make `handleSubmit` `await loginStaff(email, password)` with a loading disabled state on the `"Log in"` button.
  - Wire Forgot Password `"Send Link"` button to `await sendPasswordReset(resetEmail)`.
- `src/components/modals/SettingsModal.tsx`:
  - Remove `resetDemoData` button and `setActiveStaffId` click-to-impersonate handler.
  - Add `"Initial Password"` input (`minLength={6}`) in the `"New Staff"` form, call `await addStaff({ name, email, role, password })`.
  - Keep `"Manage Classes"` and `"Launch QR Kiosk Display"` buttons.

- [ ] **Step 3: Check TypeScript on modified auth/nav/context files**

Run: `npx tsc --noEmit`
Note: Expected to report remaining errors only in pages/modals updated in Task 6 (or pass once Task 6 updates all consumers). Verify no errors inside `AttendanceContext.tsx`, `LoginPage.tsx`, `SettingsModal.tsx`, `TopNav.tsx`, or `App.tsx`.

- [ ] **Step 4: Commit**

```bash
git rm src/components/modals/QrScanModal.tsx src/data/seedData.ts
git add src/context/AttendanceContext.tsx src/App.tsx src/components/layout/TopNav.tsx src/pages/LoginPage.tsx src/components/modals/SettingsModal.tsx
git commit -m "feat(web): wire AttendanceContext, LoginPage, and SettingsModal to Supabase; remove QrScanModal"
```

---

### Task 6: Update Web Pages, Charts & Modals for Live Backend & Remove Remaining Demo Controls

**Files:**
- Modify: `src/pages/StationsPage.tsx`
- Modify: `src/components/modals/QrKioskModal.tsx`
- Modify: `src/pages/AttendancePage.tsx`
- Modify: `src/pages/AttendanceRecapPage.tsx`
- Modify: `src/pages/EmployeesPage.tsx`
- Modify: `src/pages/LeavesPage.tsx`
- Modify: `src/components/students/RosterSpotlightCard.tsx`
- Modify: `src/components/modals/EmployeeDetailModal.tsx`
- Modify: `src/components/modals/AddEmployeeModal.tsx`
- Modify: `src/components/modals/ImportStudentsModal.tsx`
- Modify: `src/components/modals/AddLeaveModal.tsx`
- Modify: `src/components/charts/AvgCheckInChart.tsx`
- Modify: `src/components/charts/OnTimeSparkline.tsx`

**Interfaces:**
- Consumes: `kioskService.mintGateQrPayload`, `attendanceService.fetchAttendanceForDate`, `attendanceService.fetchAttendanceRange`, `attendanceService.getSignedLeaveAttachmentUrl`, `supabaseMappers.computeGateThroughputSeries`, `supabaseMappers.computeMonthlyCheckInTrends`, `supabaseMappers.computeWeekdayOnTimeRates`

- [ ] **Step 1: Update `StationsPage.tsx` and `QrKioskModal.tsx` to use `mint-gate-qr` & live scan feed**

- Replace client-side `generateRandomQrToken` + `buildStationQrPayload` with `mintGateQrPayload()` when gate is `Online`/`Degraded`. Poll/refresh on countdown expiry (`secondsLeft <= 1`) and on manual rotate (`rotateNow` / `handleManualRotate`), showing error state if `mint-gate-qr` fails.
- In `StationsPage.tsx`: remove `THROUGHPUT_SERIES`, `LATENCY_SPARK` hardcoded arrays (compute throughput via `computeGateThroughputSeries(stationEvents)` and derive latency badge directly from `gate.latencyMs`), and remove the bottom `"Choose student to test"` + `"Test Student Scan"` simulator bar.
- In `QrKioskModal.tsx`: remove the right-hand `"Simulate Student App Scan (One-click demo)"` student buttons and `"Test Expired QR Rejection"` button; replace the right column with `"Live Gate Scan Feed"` showing the latest real-time `events` from `supabase_realtime` and updating `lastResult` automatically whenever a new scan arrives!

- [ ] **Step 2: Update `AttendancePage.tsx`, `AttendanceRecapPage.tsx`, `AvgCheckInChart.tsx`, and `OnTimeSparkline.tsx`**

- In `AttendancePage.tsx`:
  - Remove `buildHistoricalStudentsForDate` and all `simulateQrScan` buttons/menu items (`Simulate QR Scan`).
  - When `pickerMode === 'single'` and `!isViewingToday`, call `fetchAttendanceForDate(format(selectedDate, 'yyyy-MM-dd'), students)` and render real historical records (showing `'Awaiting QR'` / `'Absent'` if no row exists for that date rather than fake hash data).
  - Pass `historyRows` to `AvgCheckInChart` and `OnTimeSparkline`.
- In `AttendanceRecapPage.tsx`:
  - Fetch real `attendance` rows for the selected `dateRange` via `fetchAttendanceRange(fromKey, toKey)` and compute `presentDays`, `excusedDays`, `sickDays`, `alphaDays`, `lateCountMonth` directly from real DB rows rather than synthetic multipliers.
- In `AvgCheckInChart.tsx` & `OnTimeSparkline.tsx`:
  - Remove imports from `@/data/seedData`; accept `historyRows` prop (or read from `useAttendance()`), compute series via `computeMonthlyCheckInTrends` and `computeWeekdayOnTimeRates`, and render a clean `"No historical check-ins yet"` state when empty.

- [ ] **Step 3: Update `EmployeesPage.tsx`, `RosterSpotlightCard.tsx`, `EmployeeDetailModal.tsx`, `AddEmployeeModal.tsx`, `ImportStudentsModal.tsx`, `AddLeaveModal.tsx`, and `LeavesPage.tsx`**

- `EmployeesPage.tsx` & `RosterSpotlightCard.tsx`: remove `simulateQrScan` (`Simulate Gate Scan`) and `onQuickCheckIn`; keep `Inspect Profile`, `Restore Pass`, `Set Mobile Password`, `Notify Guardian`, `Suspend/Activate`, `Delete`.
- `EmployeeDetailModal.tsx`: remove `"Simulate Gate Scan"` button in Overview tab and update Logs empty state copy to `"Scans from the student mobile app will appear here."`. Await `setStudentPassword(student.id, newPassword)` (calls `admin-manage-user`).
- `AddEmployeeModal.tsx`: add optional `"Initial Mobile Password"` field (if blank, server generates a temporary password and toast displays it once so staff can share it with the student), await `addStudent(...)`.
- `ImportStudentsModal.tsx`: replace `SAMPLE_CSV` default state with `''` (empty string) and keep placeholder `"Name, Class, Email, Guardian Name, Guardian Phone"`; await `importStudentsBatch(parsedRows)`.
- `AddLeaveModal.tsx`: await `addLeaveRequest(...)` and support `startDate`/`endDate` date inputs cleanly.
- `LeavesPage.tsx`: add `"View Attachment"` button when `lv.attachmentUrl` is set, calling `getSignedLeaveAttachmentUrl(lv.attachmentUrl)` and opening the signed URL in a new tab.

- [ ] **Step 4: Run Web typecheck & production build**

Run: `npx tsc --noEmit && npm run build && npm test`
Expected: 0 TypeScript errors, Vite build succeeds (`dist/`), all root Node tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/
git commit -m "feat(web): connect all pages, charts, kiosk, and modals to live Supabase backend"
```

---

### Task 7: Mobile Supabase Client, Mappers & Student Services

**Files:**
- Modify: `mobile/package.json`
- Create: `mobile/.env.example`
- Create: `mobile/src/lib/supabase.ts`
- Create: `mobile/src/lib/supabaseMappers.ts`
- Create: `mobile/src/services/studentService.ts`
- Create: `mobile/src/lib/__tests__/supabase-mappers.test.ts`

**Interfaces:**
- Produces in `mobile/src/lib/supabase.ts`:
  - `export const supabase: SupabaseClient`
- Produces in `mobile/src/lib/supabaseMappers.ts`:
  - `mapStudentRowToProfile(row: StudentDbRow): UserProfile`
  - `mapAttendanceRowsToRecords(rows: AttendanceDbRow[]): AttendanceRecord[]`
  - `mapLeaveRowsToRequests(rows: LeaveDbRow[]): LeaveRequest[]`
  - `mapGateStatusToPolicy(gate: GateStatusRow): ShiftPolicy & { qrMode: string; status: string }`
  - `buildStudentNotifications(records: AttendanceRecord[], leaves: LeaveRequest[], policy: ShiftPolicy): NotificationItem[]`
- Produces in `mobile/src/services/studentService.ts`:
  - `signInStudent(email: string, password: string): Promise<{ ok: boolean; profile?: UserProfile; error?: string }>`
  - `signOutStudent(): Promise<void>`
  - `sendStudentPasswordReset(email: string): Promise<{ ok: boolean; error?: string }>`
  - `fetchStudentPortalData(studentId: string): Promise<{ profile: UserProfile; policy: ShiftPolicy & { qrMode: string; status: string }; records: AttendanceRecord[]; leaves: LeaveRequest[] }>`
  - `submitQrScanRpc(parsed: ParsedQrPayload): Promise<{ ok: boolean; status?: string; checkedInAt?: string; error?: string }>`
  - `uploadLeaveAttachment(authUserId: string, uri: string, fileName?: string): Promise<string>`
  - `insertStudentLeave(input: { studentId: string; type: LeaveType; startDate: string; endDate: string; reason: string; attachmentName?: string; attachmentPath?: string }): Promise<void>`

- [ ] **Step 1: Install `@supabase/supabase-js` and `react-native-url-polyfill` in `mobile/` and write failing mapper tests**

Run: `npm --prefix mobile install @supabase/supabase-js react-native-url-polyfill`

Create `mobile/src/lib/__tests__/supabase-mappers.test.ts`:
```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStudentNotifications,
  mapAttendanceRowsToRecords,
  mapGateStatusToPolicy,
  mapLeaveRowsToRequests,
  mapStudentRowToProfile,
} from '../supabaseMappers.ts';

test('mapStudentRowToProfile maps student_code, class_group, and initials', () => {
  const profile = mapStudentRowToProfile({
    id: 'std-uuid',
    student_code: 'STD2026101',
    name: 'Maria Moore',
    email: 'maria.moore@school.edu',
    class_group: 'Grade 12 · Science',
    homeroom: 'Grade 12 · Science',
    account_status: 'Active',
  });
  assert.equal(profile.id, 'std-uuid');
  assert.equal(profile.employeeCode, 'STD2026101');
  assert.equal(profile.avatarInitials, 'MM');
  assert.equal(profile.accountStatus, 'Active');
});

test('mapGateStatusToPolicy converts minute offsets to HH:MM strings', () => {
  const policy = mapGateStatusToPolicy({
    station_code: 'MAIN-A1',
    name: 'Main Gate QR A1',
    qr_mode: 'Dynamic 5s',
    status: 'Online',
    bell_start_min: 420,
    bell_grace_min: 5,
    alpha_cutoff_min: 720,
    bell_end_min: 900,
  });
  assert.equal(policy.onTimeLimit, '07:05');
  assert.equal(policy.alphaCutoff, '12:00');
  assert.equal(policy.endTime, '15:00');
});

test('mapAttendanceRowsToRecords omits Awaiting QR placeholder rows and formats WIB time', () => {
  const records = mapAttendanceRowsToRecords([
    {
      attendance_date: '2026-12-08',
      presence: 'Check-In',
      status: 'Punctual',
      check_in_at: '2026-12-07T23:45:00.000Z',
      last_station: 'Main Gate QR A1',
      notes: 'On schedule',
    },
    {
      attendance_date: '2026-12-07',
      presence: 'Absent',
      status: 'Awaiting QR',
      check_in_at: null,
      last_station: 'Main Gate QR A1',
      notes: 'Awaiting QR',
    },
  ]);
  assert.equal(records.length, 1);
  assert.equal(records[0].status, 'hadir');
  assert.match(records[0].checkInTime ?? '', /^\d{2}:\d{2}\sWIB$/);
});

test('mapLeaveRowsToRequests & buildStudentNotifications reflect approved/pending leaves and alpha', () => {
  const leaves = mapLeaveRowsToRequests([
    {
      id: 'lv-1',
      leave_type: 'Sick Leave',
      start_date: '2026-12-08',
      end_date: '2026-12-08',
      reason: 'Fever',
      attachment_name: null,
      attachment_url: null,
      approval_status: 'Approved',
      created_at: '2026-12-08T01:00:00.000Z',
    },
  ]);
  assert.equal(leaves[0].type, 'sakit');
  assert.equal(leaves[0].status, 'Disetujui');

  const notifs = buildStudentNotifications([], leaves, {
    startTime: '06:30',
    onTimeLimit: '07:00',
    alphaCutoff: '12:00',
    endTime: '15:00',
  });
  assert.ok(notifs.some((n) => n.type === 'success'));
});
```

- [ ] **Step 2: Run mobile tests to verify failure**

Run: `node --test mobile/src/lib/__tests__/supabase-mappers.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Create `mobile/.env.example`, `mobile/src/lib/supabase.ts`, `mobile/src/lib/supabaseMappers.ts`, and `mobile/src/services/studentService.ts`**

- `mobile/.env.example`:
  ```env
  EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
  EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
  ```
- `mobile/src/lib/supabase.ts`: import `'react-native-url-polyfill/auto'`, `AsyncStorage`, `createClient(url, anonKey, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })`.
- `mobile/src/lib/supabaseMappers.ts`: map `bell_start_min + bell_grace_min` -> `onTimeLimit`, format WIB times using `Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false })` + `' WIB'`, and safely map `Graduated` -> `'Suspended'` or handle `'Active' | 'Suspended' | 'Graduated'` in `UserProfile['accountStatus']`.
- `mobile/src/services/studentService.ts`:
  - `signInStudent`: `signInWithPassword`, then query `public.students` (`auth_user_id = user.id`). If missing, `signOut()` and return `{ ok: false, error: 'Akun ini tidak terhubung ke profil siswa.' }`.
  - `submitQrScanRpc(parsed)`: call `supabase.rpc('submit_scan', { p_qr_expires_at: parsed.expiresAt ?? null, p_qr_nonce: parsed.code, p_qr_signature: parsed.sig ?? null, p_scan_method: 'Mobile App' })` and map result JSON (`ok`, `result`, `error`, `status`, `checked_in_at`).
  - `uploadLeaveAttachment(authUserId, uri, fileName)`: read blob via `fetch(uri)` -> `arrayBuffer()`, validate size `<= 5 * 1024 * 1024`, upload to `leave-attachments` at `${authUserId}/${Date.now()}-${safeFileName}`, return object path.

- [ ] **Step 4: Run mobile tests to verify they pass and commit**

Run: `npm --prefix mobile test && node --test mobile/src/lib/__tests__/supabase-mappers.test.ts`
Expected: PASS

```bash
git add mobile/package.json mobile/package-lock.json mobile/.env.example mobile/src/lib/supabase.ts mobile/src/lib/supabaseMappers.ts mobile/src/services/studentService.ts mobile/src/lib/__tests__/supabase-mappers.test.ts
git commit -m "feat(mobile): add Supabase Expo client, mappers, and student service"
```

---

### Task 8: Connect Mobile `AttendanceContext` & Remove All Mobile Demo/Simulation Screens

**Files:**
- Modify: `mobile/src/context/AttendanceContext.tsx`
- Modify: `mobile/src/app/(auth)/login.tsx`
- Modify: `mobile/src/app/scanner.tsx`
- Modify: `mobile/src/app/(tabs)/profil.tsx`
- Modify: `mobile/src/app/izin-sakit.tsx`
- Modify: `mobile/src/app/_layout.tsx`
- Modify: `mobile/src/types/attendance.ts`
- Modify: `mobile/package.json`
- Delete: `mobile/src/data/seed.ts`
- Delete: `mobile/src/app/artikel/index.tsx`
- Delete: `mobile/src/app/artikel/[id].tsx`

**Interfaces:**
- Produces in `mobile/src/context/AttendanceContext.tsx`:
  - `login(email: string, password: string): Promise<{ ok: boolean; error?: string }>`
  - `logout(): Promise<void>`
  - `sendPasswordReset(email: string): Promise<{ ok: boolean; error?: string }>`
  - `scanQrAttendance(rawQr: string): Promise<ScanQrResult>`
  - `submitLeaveRequest(input: ...): Promise<{ ok: boolean; error?: string }>`
  - `refreshData(): Promise<void>`
  - Removed from context: `articles`, `updatePolicy`, `simulateAlphaToday`, `resetDemoData`

- [ ] **Step 1: Refactor `mobile/src/context/AttendanceContext.tsx` to live Supabase Auth + RPC + Realtime**

- Remove `AsyncStorage` state persistence (`STORAGE_KEY = 'hellosense_student_state_v2'`), `DEMO_USER`, `DEMO_ARTICLES`, `buildInitialSeedData`, `simulateAlphaToday`, `resetDemoData`, `updatePolicy`.
- On mount, restore Supabase Auth session (`supabase.auth.getSession()`), listen to `onAuthStateChange`, fetch `fetchStudentPortalData`, and subscribe to `supabase.channel('hellosense-student-${profile.id}')` on `postgres_changes` for `attendance` (`filter: student_id=eq.${profile.id}`), `leaves` (`filter: student_id=eq.${profile.id}`), and `students` (`filter: id=eq.${profile.id}`).
- Track locally read notification IDs in state (or light `AsyncStorage` key `hellosense_read_notifs_v1` solely for read-badge UX, NOT attendance/auth data).
- `scanQrAttendance(rawQr)`: validate locally with `parseQrPayload(rawQr, new Date(), { requireDynamic: gateQrMode !== 'Static Poster' })`; if valid, call `await submitQrScanRpc(parsed)`, refresh portal data, and return `{ success: true, action: 'check_in', record }` or `{ success: false, error }`.
- `submitLeaveRequest(input)`: validate dates & reason (`>= 5` chars), upload attachment via `uploadLeaveAttachment` if `attachmentUri` is provided, insert via `insertStudentLeave`, refresh portal data, and return `{ ok: true }`.

- [ ] **Step 2: Remove demo/simulator UI in `(auth)/login.tsx`, `scanner.tsx`, `(tabs)/profil.tsx`, `izin-sakit.tsx`, `_layout.tsx`, and delete `seed.ts` + `artikel/`**

- `mobile/src/app/(auth)/login.tsx`:
  - Set `email` and `password` initial state to `''` (no pre-filled demo credentials).
  - Remove `"Akun Demo Siswa sudah terisi • Ketuk Login untuk masuk"` `<Pressable>` block.
  - Make `handleLogin` async (`await login(email, password)`) with `submitting` state; wire `Lupa Password?` modal to `await sendStudentPasswordReset(resetEmail)`.
- `mobile/src/app/scanner.tsx`:
  - Remove `DEMO_QR_PRESETS` and `buildLiveGateQrPayload` imports and the entire `"Simulasi Scan QR (Mode Uji / Simulator)"` bottom sheet.
  - Await `scanQrAttendance(rawData)` inside `handleQrValue`.
- `mobile/src/app/(tabs)/profil.tsx`:
  - Remove `"Alat Uji Demo (Alpha & Reset)"` `<Card>` (`simulateAlphaToday`, `resetDemoData`).
  - Remove `ALPHA_CUTOFF_OPTIONS` buttons (`updatePolicy`) so policy displays read-only values synced from `public.gate`.
- `mobile/src/app/izin-sakit.tsx`:
  - Await `submitLeaveRequest(...)` with `submitting` loading state on the submit `<Button>`.
- `mobile/src/app/_layout.tsx` & `mobile/src/types/attendance.ts`: remove `artikel` `<Stack.Screen>` entries and `ArticleItem` if unused; delete `mobile/src/data/seed.ts`, `mobile/src/app/artikel/index.tsx`, `mobile/src/app/artikel/[id].tsx`.
- Update `mobile/package.json` `"test"` script to `"node --test src/lib/__tests__/*.test.ts"`.

- [ ] **Step 3: Run Mobile tests and TypeScript check**

Run: `npm --prefix mobile test && npx --prefix mobile tsc --noEmit`
Expected: All tests PASS and 0 TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git rm mobile/src/data/seed.ts mobile/src/app/artikel/index.tsx mobile/src/app/artikel/[id].tsx
git add mobile/src mobile/package.json
git commit -m "feat(mobile): connect student app to Supabase Auth, RPC, Storage, Realtime and remove demo tools"
```

---

### Task 9: Final Verification, Zero-Demo Audit & Live Supabase Deployment Runbook

**Files:**
- Modify: `BACKEND_DATABASE_PLAN.md` (update implementation checklist & exact Edge Function/migration commands)

- [ ] **Step 1: Run full demo-feature grep audit across Web and Mobile**

Run:
```bash
grep -rn -E "simulateQrScan|simulateAlphaToday|resetDemoData|DEMO_USER|DEMO_QR_PRESETS|DEMO_ARTICLES|SEED_STUDENTS|SEED_STAFF|buildHistoricalStudentsForDate|QrScanModal|Log in with School ID|Akun Demo Siswa|Simulasi Scan QR" src mobile/src
```
Expected: exit code `1` (0 matches).

- [ ] **Step 2: Run full test suites and production builds**

Run:
```bash
npm test && npx tsc --noEmit && npm run build
npm --prefix mobile test && npx --prefix mobile tsc --noEmit
```
Expected: All unit tests pass, 0 TypeScript errors in both `src/` and `mobile/src/`, and `vite build` produces `dist/` cleanly.

- [ ] **Step 3: Document exact Supabase provisioning commands in `BACKEND_DATABASE_PLAN.md` and commit**

Update `BACKEND_DATABASE_PLAN.md` with the exact ordered commands for linking/pushing `supabase/migrations/001_init.sql`, `002_production_sync.sql`, `003_pg_cron_mark_alpha.sql`, `supabase/seed.sql`, deploying `mint-gate-qr` and `admin-manage-user`, setting `SUPABASE_SERVICE_ROLE_KEY`, running `node scripts/provision-auth-users.mjs`, and configuring `.env.local` & `mobile/.env`.

```bash
git add BACKEND_DATABASE_PLAN.md
git commit -m "docs: update Supabase deployment and verification runbook"
```
