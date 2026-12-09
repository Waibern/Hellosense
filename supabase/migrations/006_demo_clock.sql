-- ============================================================================
-- HelloSense Presentation Demo Clock Support
--   1. Adds nullable demo_now_iso timestamptz to public.gate (null = live clock)
--   2. Adds staff-only RPC public.set_demo_clock(p_demo_now_iso)
--   3. Updates public.get_gate_status() to expose demo_now_iso
--   4. Updates public.today_attendance view and public.submit_scan() to use
--      coalesce(demo_now_iso, now()) for attendance date/time & status, while
--      keeping QR expiry validation on real now()
-- ============================================================================

alter table public.gate
  add column if not exists demo_now_iso timestamptz null;

create or replace function public.set_demo_clock(
  p_demo_now_iso timestamptz default null
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'Only staff members can update the demo clock';
  end if;

  update public.gate
  set
    demo_now_iso = p_demo_now_iso,
    updated_at = now()
  where id = 1;

  return p_demo_now_iso;
end;
$$;

grant execute on function public.set_demo_clock(timestamptz) to authenticated;

drop function if exists public.get_gate_status();

create function public.get_gate_status()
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
  bell_end_min int,
  timezone text,
  scans_today bigint,
  demo_now_iso timestamptz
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
    g.bell_end_min,
    g.timezone,
    (
      select count(*)
      from public.scans sc
      where (sc.scanned_at at time zone g.timezone)::date =
        (coalesce(g.demo_now_iso, now()) at time zone g.timezone)::date
    ) as scans_today,
    g.demo_now_iso
  from public.gate g
  where g.id = 1;
$$;

grant execute on function public.get_gate_status() to authenticated;

create or replace view public.today_attendance
with (security_invoker = true) as
with gate_clock as (
  select
    coalesce((select timezone from public.gate where id = 1), 'Asia/Jakarta') as tz,
    coalesce((select alpha_cutoff_min from public.gate where id = 1), 720) as alpha_min,
    coalesce((select demo_now_iso from public.gate where id = 1), now()) as effective_now
),
local_ctx as (
  select
    (effective_now at time zone tz)::date as today_date,
    extract(hour from (effective_now at time zone tz))::int * 60
      + extract(minute from (effective_now at time zone tz))::int as now_min,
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
  coalesce(stats.late_count_month, 0) as late_count_month,
  s.gender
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
set search_path = public, extensions
as $$
declare
  v_gate public.gate%rowtype;
  v_student public.students%rowtype;
  v_existing public.attendance%rowtype;
  v_is_staff boolean := public.is_staff();
  v_clean_code text;
  v_expected_sig text;
  v_real_now timestamptz := now();
  v_now timestamptz;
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
  v_now := coalesce(v_gate.demo_now_iso, v_real_now);
  v_local_now := v_now at time zone v_gate.timezone;

  if v_gate.status = 'Offline' then
    return jsonb_build_object('ok', false, 'error', 'Main Gate QR A1 is currently offline');
  end if;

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

  if v_gate.qr_mode <> 'Static Poster' then
    if p_qr_expires_at is null or p_qr_nonce is null or p_qr_signature is null then
      insert into public.scans (
        student_id, scanned_student_code, student_name,
        station_code, station_name, zone, direction, scan_method, result, scanned_at
      ) values (
        v_student.id, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'),
        coalesce(v_student.name, 'Unsigned QR Payload'),
        v_gate.station_code, v_gate.name, v_gate.zone,
        'Denied', p_scan_method, 'Denied - Expired QR', v_now
      ) returning id into v_scan_id;

      return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'error', 'QR Code tidak memiliki tanda tangan keamanan.', 'scan_id', v_scan_id);
    end if;
  end if;

  if p_qr_expires_at is not null and p_qr_expires_at < v_real_now then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result, scanned_at
    ) values (
      v_student.id, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'),
      coalesce(v_student.name, 'Expired QR Screenshot'),
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Expired QR', v_now
    ) returning id into v_scan_id;

    return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'error', 'QR Code gerbang sudah kedaluwarsa. Pindai QR terbaru di layar.', 'scan_id', v_scan_id);
  end if;

  if p_qr_signature is not null and p_qr_nonce is not null and p_qr_expires_at is not null then
    v_expected_sig := encode(
      hmac(
        v_gate.station_code || '|' || p_qr_nonce || '|' || floor(extract(epoch from p_qr_expires_at))::bigint::text,
        v_gate.signing_secret,
        'sha256'
      ),
      'hex'
    );
    if p_qr_signature <> v_expected_sig then
      insert into public.scans (
        student_id, scanned_student_code, student_name,
        station_code, station_name, zone, direction, scan_method, result, scanned_at
      ) values (
        v_student.id, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'),
        coalesce(v_student.name, 'Invalid QR Signature'),
        v_gate.station_code, v_gate.name, v_gate.zone,
        'Denied', p_scan_method, 'Denied - Expired QR', v_now
      ) returning id into v_scan_id;

      return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'error', 'Tanda tangan QR Code tidak valid.', 'scan_id', v_scan_id);
    end if;
  end if;

  if v_student.id is null then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result, scanned_at
    ) values (
      null, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'), 'Unrecognized Student',
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Unknown Student', v_now
    ) returning id into v_scan_id;

    return jsonb_build_object('ok', false, 'result', 'Denied - Unknown Student', 'error', 'Siswa tidak terdaftar.', 'scan_id', v_scan_id);
  end if;

  if v_student.account_status <> 'Active' then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result, scanned_at
    ) values (
      v_student.id, v_student.student_code, v_student.name,
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Suspended Account', v_now
    ) returning id into v_scan_id;

    return jsonb_build_object(
      'ok', false,
      'result', 'Denied - Suspended Account',
      'error', format('Akun siswa berstatus %s. Hubungi admin sekolah.', v_student.account_status),
      'scan_id', v_scan_id
    );
  end if;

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
      station_code, station_name, zone, direction, scan_method, result, scanned_at
    ) values (
      v_student.id, v_student.student_code, v_student.name,
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - On Approved Leave', v_now
    ) returning id into v_scan_id;

    return jsonb_build_object(
      'ok', false,
      'result', 'Denied - On Approved Leave',
      'error', format('Today is recorded as approved %s.', v_existing.status),
      'scan_id', v_scan_id
    );
  end if;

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
