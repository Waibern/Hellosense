-- ============================================================================
-- HelloSense Student QR Attendance — Full Supabase Schema (6 Simple Tables)
-- ============================================================================
-- Tables:
--   1. staff       (admins, coordinators, homeroom teachers & gate officers)
--   2. students    (student roster + mobile auth link + guardian info)
--   3. gate        (single school gate settings + bell & alpha cutoff schedule)
--   4. scans       (live log of all QR check-in attempts, granted & denied)
--   5. attendance  (1 row per student per day for roll call, recap & stats)
--   6. leaves      (sick, excused, school activity & half-day passes)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. STAFF (Admins, Coordinators, Homeroom Teachers & Gate Officers)
-- ----------------------------------------------------------------------------
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  email text not null unique,
  role text not null default 'Coordinator'
    check (role in ('Admin', 'Coordinator', 'Homeroom Teacher', 'Gate Officer')),
  homeroom_class text,                               -- e.g. 'Grade 12 · Science'
  room text,                                         -- e.g. 'Room 301'
  portrait_seed int not null default 1 check (portrait_seed between 1 and 10),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_staff_role on public.staff(role);

-- ----------------------------------------------------------------------------
-- 2. STUDENTS (Roster + Mobile Login + Guardian Contact)
-- ----------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  student_code text not null unique,                 -- e.g. STD2026101
  name text not null,
  email text not null unique,
  class_group text not null,                         -- e.g. 'Grade 12 · Science'
  homeroom text not null,
  guardian_name text,
  guardian_phone text,
  portrait_seed int not null default 1 check (portrait_seed between 1 and 10),
  account_status text not null default 'Active'
    check (account_status in ('Active', 'Suspended', 'Graduated')),
  allowed_zones text[] not null default array['Main Gate'],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_students_class_group on public.students(class_group);
create index if not exists idx_students_status on public.students(account_status);

-- ----------------------------------------------------------------------------
-- 3. GATE (Single School Gate + Bell & Alpha Schedule)
-- ----------------------------------------------------------------------------
create table if not exists public.gate (
  id int primary key default 1 check (id = 1),         -- enforces 1 gate row
  station_code text not null default 'MAIN-A1',
  name text not null default 'Main Gate QR A1',
  zone text not null default 'Main Gate',
  location text not null default 'North School Entrance',
  qr_mode text not null default 'Dynamic 5s'
    check (qr_mode in ('Dynamic 5s', 'Static Poster', 'Kiosk Camera')),
  refresh_interval_sec int not null default 5 check (refresh_interval_sec >= 0),
  direction_mode text not null default 'Entry Gate'
    check (direction_mode in ('Entry Gate')),
  status text not null default 'Online'
    check (status in ('Online', 'Degraded', 'Offline')),
  latency_ms int not null default 32,
  bell_start_min int not null default 420,           -- 420 = 07:00 AM
  bell_grace_min int not null default 0,
  alpha_cutoff_min int not null default 720,         -- 720 = 12:00 PM
  timezone text not null default 'Asia/Jakarta',
  signing_secret text not null default encode(gen_random_bytes(32), 'hex'),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. SCANS (Immutable Audit Log: Granted + Denied Attempts)
-- ----------------------------------------------------------------------------
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete set null,
  scanned_student_code text not null,
  student_name text not null,                        -- snapshot at scan time
  station_code text not null default 'MAIN-A1',
  station_name text not null default 'Main Gate QR A1',
  zone text not null default 'Main Gate',
  direction text not null check (direction in ('Check-In', 'Denied')),
  scan_method text not null default 'Mobile App'
    check (scan_method in ('Mobile App', 'Classroom Kiosk')),
  result text not null
    check (result in (
      'Granted',
      'Denied - Expired QR',
      'Denied - Suspended Account',
      'Denied - Unknown Student',
      'Denied - On Approved Leave'
    )),
  scanned_at timestamptz not null default now()
);

create index if not exists idx_scans_scanned_at on public.scans(scanned_at desc);
create index if not exists idx_scans_student on public.scans(student_id, scanned_at desc);

-- ----------------------------------------------------------------------------
-- 5. ATTENDANCE (1 Row per Student per School Date)
-- ----------------------------------------------------------------------------
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  attendance_date date not null default current_date,
  presence text not null default 'Absent'
    check (presence in ('Check-In', 'Absent')),
  status text not null default 'Awaiting QR'
    check (status in ('Punctual', 'Late Check-in', 'Excused', 'Sick Leave', 'Alpha', 'Awaiting QR')),
  check_in_at timestamptz,
  last_station text not null default 'Main Gate QR A1',
  notes text not null default '',
  recap_status text not null default 'Needs Review'
    check (recap_status in ('QR Verified', 'Approved', 'Needs Review')),
  parent_notified_at timestamptz,
  approved_by uuid references public.staff(id) on delete set null,
  approved_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (student_id, attendance_date)
);

create index if not exists idx_attendance_date on public.attendance(attendance_date desc);
create index if not exists idx_attendance_student_date on public.attendance(student_id, attendance_date desc);

-- ----------------------------------------------------------------------------
-- 6. LEAVES (Sick / Excused / School Activity / Half-Day)
-- ----------------------------------------------------------------------------
create table if not exists public.leaves (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  leave_type text not null
    check (leave_type in ('Excused Leave', 'Sick Leave', 'School Activity', 'Half-Day Pass')),
  start_date date not null,
  end_date date not null,
  date_range_label text not null,                    -- e.g. 'Dec 06 – Dec 07'
  days numeric(4, 1) not null default 1 check (days > 0),
  reason text not null,
  attachment_name text,
  attachment_url text,
  approval_status text not null default 'Pending'
    check (approval_status in ('Pending', 'Approved', 'Declined')),
  reviewed_by uuid references public.staff(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index if not exists idx_leaves_student on public.leaves(student_id, created_at desc);
create index if not exists idx_leaves_status on public.leaves(approval_status);

-- ============================================================================
-- UPDATED_AT TRIGGER
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_staff_updated_at on public.staff;
create trigger trg_staff_updated_at
  before update on public.staff
  for each row execute function public.set_updated_at();

drop trigger if exists trg_students_updated_at on public.students;
create trigger trg_students_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

drop trigger if exists trg_gate_updated_at on public.gate;
create trigger trg_gate_updated_at
  before update on public.gate
  for each row execute function public.set_updated_at();

drop trigger if exists trg_attendance_updated_at on public.attendance;
create trigger trg_attendance_updated_at
  before update on public.attendance
  for each row execute function public.set_updated_at();

-- ============================================================================
-- AUTH HELPERS & ROW-LEVEL SECURITY (RLS)
-- ============================================================================
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(
      lower(auth.jwt() -> 'app_metadata' ->> 'role') in (
        'admin',
        'coordinator',
        'homeroom teacher',
        'gate officer',
        'staff',
        'teacher'
      ),
      false
    )
    or exists (
      select 1 from public.staff
      where auth_user_id = auth.uid()
        and is_active = true
    );
$$;

create or replace function public.current_staff_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.staff where auth_user_id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.students where auth_user_id = auth.uid() limit 1;
$$;

alter table public.staff enable row level security;
alter table public.students enable row level security;
alter table public.gate enable row level security;
alter table public.scans enable row level security;
alter table public.attendance enable row level security;
alter table public.leaves enable row level security;

-- staff: staff can read/manage staff
drop policy if exists "staff_all_staff" on public.staff;
create policy "staff_all_staff" on public.staff
  for all using (public.is_staff()) with check (public.is_staff());

-- students: staff full access; students read their own profile
drop policy if exists "staff_all_students" on public.students;
create policy "staff_all_students" on public.students
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "student_read_self" on public.students;
create policy "student_read_self" on public.students
  for select using (auth_user_id = auth.uid());

-- gate: staff only (never expose signing_secret directly to students)
drop policy if exists "staff_all_gate" on public.gate;
create policy "staff_all_gate" on public.gate
  for all using (public.is_staff()) with check (public.is_staff());

-- scans: staff read/write; students read own scan logs
drop policy if exists "staff_all_scans" on public.scans;
create policy "staff_all_scans" on public.scans
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "student_read_own_scans" on public.scans;
create policy "student_read_own_scans" on public.scans
  for select using (student_id = public.current_student_id());

-- attendance: staff full access; students read own attendance
drop policy if exists "staff_all_attendance" on public.attendance;
create policy "staff_all_attendance" on public.attendance
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "student_read_own_attendance" on public.attendance;
create policy "student_read_own_attendance" on public.attendance
  for select using (student_id = public.current_student_id());

-- leaves: staff full access; students read & submit their own requests
drop policy if exists "staff_all_leaves" on public.leaves;
create policy "staff_all_leaves" on public.leaves
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "student_read_own_leaves" on public.leaves;
create policy "student_read_own_leaves" on public.leaves
  for select using (student_id = public.current_student_id());

drop policy if exists "student_insert_own_leave" on public.leaves;
create policy "student_insert_own_leave" on public.leaves
  for insert with check (
    student_id = public.current_student_id()
    and approval_status = 'Pending'
  );

-- ============================================================================
-- SAFE PUBLIC GATE RPC (Hides signing_secret)
-- ============================================================================
create or replace function public.get_gate_status()
returns table (
  station_code text,
  name text,
  zone text,
  location text,
  qr_mode text,
  refresh_interval_sec int,
  status text,
  bell_start_min int,
  bell_grace_min int,
  alpha_cutoff_min int,
  timezone text,
  scans_today bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    g.station_code,
    g.name,
    g.zone,
    g.location,
    g.qr_mode,
    g.refresh_interval_sec,
    g.status,
    g.bell_start_min,
    g.bell_grace_min,
    g.alpha_cutoff_min,
    g.timezone,
    (
      select count(*)
      from public.scans sc
      where (sc.scanned_at at time zone g.timezone)::date = (now() at time zone g.timezone)::date
    ) as scans_today
  from public.gate g
  where g.id = 1;
$$;

grant execute on function public.get_gate_status() to authenticated;

-- ============================================================================
-- DASHBOARD VIEW: Students + Today's Attendance + Cycle Totals
-- ============================================================================
create or replace view public.today_attendance
with (security_invoker = true) as
with gate_clock as (
  select
    coalesce((select timezone from public.gate where id = 1), 'Asia/Jakarta') as tz,
    coalesce((select alpha_cutoff_min from public.gate where id = 1), 720) as alpha_min
),
local_ctx as (
  select
    (now() at time zone tz)::date as today_date,
    extract(hour from (now() at time zone tz))::int * 60
      + extract(minute from (now() at time zone tz))::int as now_min,
    alpha_min
  from gate_clock
)
select
  s.id,
  s.student_code,
  s.name,
  s.homeroom,
  s.class_group,
  s.email,
  s.guardian_name,
  s.guardian_phone,
  s.portrait_seed,
  s.account_status,
  s.allowed_zones,
  coalesce(a.presence, 'Absent') as presence,
  a.check_in_at,
  case
    when a.id is not null then a.status
    when pending_lv.id is not null then 'Awaiting QR'
    when lc.now_min >= lc.alpha_min then 'Alpha'
    else 'Awaiting QR'
  end as status,
  coalesce(
    a.notes,
    case
      when pending_lv.id is not null then format('Pending %s · awaiting review', pending_lv.leave_type)
      when lc.now_min >= lc.alpha_min then 'Did not check in before cutoff · No leave on file'
      else 'Awaiting QR check-in'
    end
  ) as notes,
  coalesce(a.last_station, 'Main Gate QR A1') as last_station,
  coalesce(a.recap_status, 'Needs Review') as recap_status,
  a.parent_notified_at,
  coalesce(stats.present_days, 0) as present_days,
  coalesce(stats.late_count_month, 0) as late_count_month
from public.students s
cross join local_ctx lc
left join public.attendance a
  on a.student_id = s.id
 and a.attendance_date = lc.today_date
left join lateral (
  select l.id, l.leave_type
  from public.leaves l
  where l.student_id = s.id
    and lc.today_date between l.start_date and l.end_date
    and l.approval_status = 'Pending'
  order by l.created_at desc
  limit 1
) pending_lv on true
left join lateral (
  select
    count(*) filter (where d.presence = 'Check-In')::int as present_days,
    count(*) filter (
      where d.status = 'Late Check-in'
        and date_trunc('month', d.attendance_date) = date_trunc('month', lc.today_date)
    )::int as late_count_month
  from public.attendance d
  where d.student_id = s.id
) stats on true;

-- ============================================================================
-- RPC: SUBMIT SCAN (Used by React Native Student App + Dashboard Simulator)
-- ============================================================================
create or replace function public.submit_scan(
  p_student_code text default null,
  p_qr_expires_at timestamptz default null,
  p_qr_nonce text default null,
  p_qr_signature text default null,
  p_scan_method text default 'Mobile App'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gate public.gate%rowtype;
  v_student public.students%rowtype;
  v_existing public.attendance%rowtype;
  v_is_staff boolean := public.is_staff();
  v_clean_code text;
  v_expected_sig text;
  v_now timestamptz := now();
  v_local_now timestamp;
  v_cutoff_min int;
  v_now_min int;
  v_status text;
  v_notes text;
  v_scan_id uuid;
begin
  select * into v_gate from public.gate where id = 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Gate is not configured');
  end if;
  v_local_now := v_now at time zone v_gate.timezone;

  if v_gate.status = 'Offline' then
    return jsonb_build_object('ok', false, 'error', 'Main Gate QR A1 is currently offline');
  end if;

  -- If called by a logged-in student, lock identity to their auth_user_id
  if not v_is_staff then
    select * into v_student from public.students where auth_user_id = auth.uid();
    if not found then
      return jsonb_build_object('ok', false, 'error', 'No student profile linked to this account');
    end if;
    v_clean_code := v_student.student_code;
  else
    v_clean_code := upper(trim(coalesce(p_student_code, '')));
    select * into v_student from public.students where upper(student_code) = v_clean_code;
  end if;

  -- 1. Enforce Dynamic QR expiry & HMAC signature for student scans when not Static Poster
  if not v_is_staff and v_gate.qr_mode <> 'Static Poster' then
    if p_qr_expires_at is null or p_qr_nonce is null or p_qr_signature is null then
      insert into public.scans (
        student_id, scanned_student_code, student_name,
        station_code, station_name, zone, direction, scan_method, result
      ) values (
        v_student.id, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'),
        coalesce(v_student.name, 'Unsigned QR Payload'),
        v_gate.station_code, v_gate.name, v_gate.zone,
        'Denied', p_scan_method, 'Denied - Expired QR'
      ) returning id into v_scan_id;

      return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'scan_id', v_scan_id);
    end if;
  end if;

  if p_qr_expires_at is not null and p_qr_expires_at < v_now then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result
    ) values (
      v_student.id, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'),
      coalesce(v_student.name, 'Expired QR Screenshot'),
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Expired QR'
    ) returning id into v_scan_id;

    return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'scan_id', v_scan_id);
  end if;

  if p_qr_signature is not null and p_qr_nonce is not null and p_qr_expires_at is not null then
    v_expected_sig := encode(
      hmac(
        v_gate.station_code || '|' || p_qr_nonce || '|' || extract(epoch from p_qr_expires_at)::bigint::text,
        v_gate.signing_secret,
        'sha256'
      ),
      'hex'
    );
    if p_qr_signature <> v_expected_sig then
      insert into public.scans (
        student_id, scanned_student_code, student_name,
        station_code, station_name, zone, direction, scan_method, result
      ) values (
        v_student.id, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'),
        coalesce(v_student.name, 'Invalid QR Signature'),
        v_gate.station_code, v_gate.name, v_gate.zone,
        'Denied', p_scan_method, 'Denied - Expired QR'
      ) returning id into v_scan_id;

      return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'scan_id', v_scan_id);
    end if;
  end if;

  -- 2. Unknown student check
  if v_student.id is null then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result
    ) values (
      null, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'), 'Unrecognized Student',
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Unknown Student'
    ) returning id into v_scan_id;

    return jsonb_build_object('ok', false, 'result', 'Denied - Unknown Student', 'scan_id', v_scan_id);
  end if;

  -- 3. Suspended account check
  if v_student.account_status = 'Suspended' then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result
    ) values (
      v_student.id, v_student.student_code, v_student.name,
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Suspended Account'
    ) returning id into v_scan_id;

    return jsonb_build_object('ok', false, 'result', 'Denied - Suspended Account', 'scan_id', v_scan_id);
  end if;

  -- 4. Guard against duplicate check-ins OR check-ins on approved leave
  select *
  into v_existing
  from public.attendance
  where student_id = v_student.id
    and attendance_date = v_local_now::date;

  if found and v_existing.presence = 'Check-In' then
    return jsonb_build_object(
      'ok', false,
      'result', 'Already Checked In',
      'error', format(
        'Already checked in today (%s)',
        to_char(v_existing.check_in_at at time zone v_gate.timezone, 'HH12:MI AM')
      ),
      'checked_in_at', v_existing.check_in_at
    );
  end if;

  if found and v_existing.presence = 'Absent' and v_existing.status in ('Sick Leave', 'Excused') then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result
    ) values (
      v_student.id, v_student.student_code, v_student.name,
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - On Approved Leave'
    ) returning id into v_scan_id;

    return jsonb_build_object(
      'ok', false,
      'result', 'Denied - On Approved Leave',
      'error', format('Today is recorded as approved %s.', v_existing.status),
      'scan_id', v_scan_id
    );
  end if;

  -- 5. Punctual vs Late Check-In calculation (in school local timezone)
  v_cutoff_min := v_gate.bell_start_min + v_gate.bell_grace_min;
  v_now_min := extract(hour from v_local_now)::int * 60 + extract(minute from v_local_now)::int;

  if v_now_min > v_cutoff_min then
    v_status := 'Late Check-in';
    v_notes := format('Arrived %s mins late · %s', v_now_min - v_cutoff_min, v_gate.name);
  else
    v_status := 'Punctual';
    v_notes := format('Verified QR check-in · %s', v_gate.name);
  end if;

  insert into public.scans (
    student_id, scanned_student_code, student_name,
    station_code, station_name, zone, direction, scan_method, result, scanned_at
  ) values (
    v_student.id, v_student.student_code, v_student.name,
    v_gate.station_code, v_gate.name, v_gate.zone,
    'Check-In', p_scan_method, 'Granted', v_now
  ) returning id into v_scan_id;

  insert into public.attendance (
    student_id, attendance_date, presence, status, check_in_at, last_station, notes, recap_status
  ) values (
    v_student.id, v_local_now::date, 'Check-In', v_status, v_now, v_gate.name, v_notes, 'QR Verified'
  )
  on conflict (student_id, attendance_date) do update set
    presence = 'Check-In',
    status = excluded.status,
    check_in_at = excluded.check_in_at,
    last_station = excluded.last_station,
    notes = excluded.notes,
    recap_status = 'QR Verified';

  return jsonb_build_object(
    'ok', true,
    'result', 'Granted',
    'status', v_status,
    'student_id', v_student.id,
    'scan_id', v_scan_id,
    'checked_in_at', v_now
  );
end;
$$;

grant execute on function public.submit_scan(text, timestamptz, text, text, text) to authenticated;

-- ============================================================================
-- RPC: REVIEW LEAVE (Syncs attendance automatically)
-- ============================================================================
create or replace function public.review_leave(
  p_leave_id uuid,
  p_decision text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_leave public.leaves%rowtype;
  v_staff_id uuid;
  v_att_status text;
  v_d date;
begin
  if not public.is_staff() then
    raise exception 'Only staff can review leave requests';
  end if;

  if p_decision not in ('Approved', 'Declined') then
    raise exception 'Decision must be Approved or Declined';
  end if;

  v_staff_id := public.current_staff_id();

  update public.leaves
  set approval_status = p_decision,
      reviewed_by = v_staff_id,
      reviewed_at = now()
  where id = p_leave_id
  returning * into v_leave;

  if not found then
    raise exception 'Leave request not found';
  end if;

  if p_decision = 'Approved' then
    v_att_status := case when v_leave.leave_type = 'Sick Leave' then 'Sick Leave' else 'Excused' end;
  else
    v_att_status := 'Alpha';
  end if;

  v_d := v_leave.start_date;
  while v_d <= v_leave.end_date loop
    insert into public.attendance (
      student_id, attendance_date, presence, status, notes, recap_status, approved_by, approved_at
    ) values (
      v_leave.student_id,
      v_d,
      'Absent',
      v_att_status,
      case when p_decision = 'Approved'
        then format('%s approved · %s', v_leave.leave_type, v_leave.date_range_label)
        else 'Leave declined · Marked Alpha'
      end,
      case when p_decision = 'Approved' then 'Approved' else 'Needs Review' end,
      case when p_decision = 'Approved' then v_staff_id else null end,
      case when p_decision = 'Approved' then now() else null end
    )
    on conflict (student_id, attendance_date) do update set
      status = case
        when public.attendance.presence = 'Check-In' then public.attendance.status
        else excluded.status
      end,
      notes = case
        when public.attendance.presence = 'Check-In' then public.attendance.notes
        else excluded.notes
      end;

    v_d := v_d + interval '1 day';
  end loop;
end;
$$;

grant execute on function public.review_leave(uuid, text) to authenticated;

-- ============================================================================
-- RPC: MARK ALPHA (Run via pg_cron after alpha_cutoff_min, e.g. 12:00 PM)
-- ============================================================================
create or replace function public.mark_alpha(p_date date default null)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gate public.gate%rowtype;
  v_local_now timestamp;
  v_target_date date;
  v_now_min int;
  v_count int;
begin
  select * into v_gate from public.gate where id = 1;
  v_local_now := now() at time zone coalesce(v_gate.timezone, 'Asia/Jakarta');
  v_target_date := coalesce(p_date, v_local_now::date);
  v_now_min := extract(hour from v_local_now)::int * 60 + extract(minute from v_local_now)::int;

  -- For today, wait until alpha_cutoff_min (12:00) before marking Alpha
  if v_target_date = v_local_now::date and v_now_min < coalesce(v_gate.alpha_cutoff_min, 720) then
    return 0;
  end if;

  with missing as (
    select
      s.id as student_id,
      lv.leave_type,
      lv.approval_status
    from public.students s
    left join public.attendance a
      on a.student_id = s.id and a.attendance_date = v_target_date
    left join lateral (
      select l.leave_type, l.approval_status
      from public.leaves l
      where l.student_id = s.id
        and v_target_date between l.start_date and l.end_date
        and l.approval_status <> 'Declined'
      order by l.created_at desc
      limit 1
    ) lv on true
    where s.account_status <> 'Graduated'
      and a.id is null
  ),
  inserted as (
    insert into public.attendance (
      student_id, attendance_date, presence, status, notes, recap_status
    )
    select
      m.student_id,
      v_target_date,
      'Absent',
      case
        when m.approval_status = 'Approved' and m.leave_type = 'Sick Leave' then 'Sick Leave'
        when m.approval_status = 'Approved' then 'Excused'
        when m.approval_status = 'Pending' then 'Awaiting QR'
        else 'Alpha'
      end,
      case
        when m.approval_status = 'Approved' then format('%s approved on file', m.leave_type)
        when m.approval_status = 'Pending' then format('Pending %s · awaiting review', m.leave_type)
        else 'Did not check in before cutoff · No leave on file'
      end,
      'Needs Review'
    from missing m
    returning 1
  )
  select count(*) into v_count from inserted;

  return v_count;
end;
$$;

-- ============================================================================
-- REALTIME (Live Gate Scans + Attendance Feed on Web & Mobile)
-- ============================================================================
alter publication supabase_realtime add table public.scans;
alter publication supabase_realtime add table public.attendance;
alter publication supabase_realtime add table public.leaves;
