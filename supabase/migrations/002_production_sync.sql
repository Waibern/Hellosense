-- ============================================================================
-- HelloSense Production Sync Migration
--   1. Adds bell_end_min to gate + updates get_gate_status()
--   2. Adds public.classes + RLS + atomic rename/delete RPCs
--   3. Fixes submit_scan search_path (public, extensions) for pgcrypto hmac()
--   4. Adds staff RPCs (mark_student_attendance, notify_guardian, approve_recap, update_bell_schedule)
--   5. Configures private Storage bucket leave-attachments + RLS
--   6. Enables Realtime on classes, gate, and students
-- ============================================================================

-- 1. Gate end-of-day bell column & updated get_gate_status()
alter table public.gate
  add column if not exists bell_end_min int not null default 900;

drop function if exists public.get_gate_status();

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
  bell_end_min int,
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
    g.bell_end_min,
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

-- 2. Classes table + RLS + RPCs
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_label text not null,
  homeroom_teacher text not null default 'Homeroom Teacher',
  room text not null default 'Room TBD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_classes_updated_at on public.classes;
create trigger trg_classes_updated_at
  before update on public.classes
  for each row execute function public.set_updated_at();

alter table public.classes enable row level security;

drop policy if exists "staff_all_classes" on public.classes;
create policy "staff_all_classes" on public.classes
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "authenticated_read_classes" on public.classes;
create policy "authenticated_read_classes" on public.classes
  for select using (auth.uid() is not null);

create or replace function public.rename_class(
  p_class_id uuid,
  p_name text,
  p_short_label text,
  p_teacher text,
  p_room text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.classes%rowtype;
  v_clean_name text := trim(coalesce(p_name, ''));
begin
  if not public.is_staff() then
    raise exception 'Only staff can update classes';
  end if;
  if v_clean_name = '' then
    raise exception 'Class name is required';
  end if;

  select * into v_existing from public.classes where id = p_class_id;
  if not found then
    raise exception 'Class not found';
  end if;

  update public.classes
  set name = v_clean_name,
      short_label = coalesce(nullif(trim(p_short_label), ''), v_existing.short_label),
      homeroom_teacher = coalesce(nullif(trim(p_teacher), ''), v_existing.homeroom_teacher),
      room = coalesce(nullif(trim(p_room), ''), v_existing.room)
  where id = p_class_id;

  if v_existing.name <> v_clean_name then
    update public.students
    set class_group = v_clean_name,
        homeroom = v_clean_name
    where class_group = v_existing.name;
  end if;
end;
$$;

grant execute on function public.rename_class(uuid, text, text, text, text) to authenticated;

create or replace function public.delete_class_and_reassign(
  p_class_id uuid,
  p_reassign_to text default null
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
  v_target public.classes%rowtype;
  v_fallback text;
  v_moved int := 0;
begin
  if not public.is_staff() then
    raise exception 'Only staff can delete classes';
  end if;

  select count(*) into v_total from public.classes;
  if v_total <= 1 then
    raise exception 'At least one class must remain in the directory';
  end if;

  select * into v_target from public.classes where id = p_class_id;
  if not found then
    raise exception 'Class not found';
  end if;

  select name into v_fallback
  from public.classes
  where id <> p_class_id
    and (p_reassign_to is null or name = p_reassign_to)
  order by created_at asc
  limit 1;

  if v_fallback is null then
    select name into v_fallback
    from public.classes
    where id <> p_class_id
    order by created_at asc
    limit 1;
  end if;

  update public.students
  set class_group = v_fallback,
      homeroom = v_fallback
  where class_group = v_target.name;
  get diagnostics v_moved = row_count;

  delete from public.classes where id = p_class_id;
  return v_moved;
end;
$$;

grant execute on function public.delete_class_and_reassign(uuid, text) to authenticated;

-- 3. Fix submit_scan search_path so pgcrypto hmac() resolves cleanly in Supabase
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
        station_code, station_name, zone, direction, scan_method, result
      ) values (
        v_student.id, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'),
        coalesce(v_student.name, 'Unsigned QR Payload'),
        v_gate.station_code, v_gate.name, v_gate.zone,
        'Denied', p_scan_method, 'Denied - Expired QR'
      ) returning id into v_scan_id;

      return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'error', 'QR Code tidak memiliki tanda tangan keamanan.', 'scan_id', v_scan_id);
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

    return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'error', 'QR Code gerbang sudah kedaluwarsa. Pindai QR terbaru di layar.', 'scan_id', v_scan_id);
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

      return jsonb_build_object('ok', false, 'result', 'Denied - Expired QR', 'error', 'Tanda tangan QR Code tidak valid.', 'scan_id', v_scan_id);
    end if;
  end if;

  if v_student.id is null then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result
    ) values (
      null, coalesce(nullif(v_clean_code, ''), 'UNKNOWN'), 'Unrecognized Student',
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Unknown Student'
    ) returning id into v_scan_id;

    return jsonb_build_object('ok', false, 'result', 'Denied - Unknown Student', 'error', 'Siswa tidak terdaftar.', 'scan_id', v_scan_id);
  end if;

  if v_student.account_status = 'Suspended' then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result
    ) values (
      v_student.id, v_student.student_code, v_student.name,
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Suspended Account'
    ) returning id into v_scan_id;

    return jsonb_build_object('ok', false, 'result', 'Denied - Suspended Account', 'error', 'Akun siswa berstatus Suspended. Hubungi admin sekolah.', 'scan_id', v_scan_id);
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

-- 4. Staff roll-call, guardian notice, recap approval, and bell schedule RPCs
create or replace function public.mark_student_attendance(
  p_student_ids uuid[],
  p_status text,
  p_custom_note text default null
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_today date;
  v_now timestamptz := now();
  v_staff_id uuid := public.current_staff_id();
  v_presence text;
  v_default_note text;
  v_note text;
  v_sid uuid;
  v_count int := 0;
begin
  if not public.is_staff() then
    raise exception 'Only staff can mark student attendance';
  end if;
  if p_status not in ('Punctual', 'Late Check-in', 'Excused', 'Sick Leave', 'Alpha', 'Awaiting QR') then
    raise exception 'Invalid attendance status: %', p_status;
  end if;

  select coalesce(timezone, 'Asia/Jakarta') into v_tz from public.gate where id = 1;
  v_today := (v_now at time zone coalesce(v_tz, 'Asia/Jakarta'))::date;
  v_presence := case when p_status in ('Punctual', 'Late Check-in') then 'Check-In' else 'Absent' end;

  v_default_note := case p_status
    when 'Punctual' then 'Marked by teacher · Present'
    when 'Late Check-in' then 'Marked by teacher · Late arrival'
    when 'Sick Leave' then 'Marked by teacher · Sick Leave'
    when 'Excused' then 'Marked by teacher · Excused (Izin)'
    when 'Alpha' then 'Marked by teacher · Alpha (Unexcused)'
    else 'Awaiting QR check-in'
  end;
  v_note := coalesce(nullif(trim(coalesce(p_custom_note, '')), ''), v_default_note);

  foreach v_sid in array coalesce(p_student_ids, array[]::uuid[]) loop
    insert into public.attendance (
      student_id, attendance_date, presence, status, check_in_at, last_station, notes, recap_status, approved_by, approved_at
    ) values (
      v_sid,
      v_today,
      v_presence,
      p_status,
      case when v_presence = 'Check-In' then v_now else null end,
      case when v_presence = 'Check-In' then 'Teacher Roll-Call' else 'Main Gate QR A1' end,
      v_note,
      'Approved',
      v_staff_id,
      v_now
    )
    on conflict (student_id, attendance_date) do update set
      presence = excluded.presence,
      status = excluded.status,
      check_in_at = case
        when excluded.presence = 'Check-In' then coalesce(public.attendance.check_in_at, excluded.check_in_at)
        else null
      end,
      last_station = excluded.last_station,
      notes = excluded.notes,
      recap_status = 'Approved',
      approved_by = v_staff_id,
      approved_at = v_now;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

grant execute on function public.mark_student_attendance(uuid[], text, text) to authenticated;

create or replace function public.notify_guardian(
  p_student_id uuid,
  p_note_override text default null
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_today date;
  v_now timestamptz := now();
  v_clock text;
  v_existing public.attendance%rowtype;
  v_note text;
begin
  if not public.is_staff() then
    raise exception 'Only staff can log guardian notifications';
  end if;

  select coalesce(timezone, 'Asia/Jakarta') into v_tz from public.gate where id = 1;
  v_tz := coalesce(v_tz, 'Asia/Jakarta');
  v_today := (v_now at time zone v_tz)::date;
  v_clock := to_char(v_now at time zone v_tz, 'HH12:MI AM');

  select * into v_existing
  from public.attendance
  where student_id = p_student_id and attendance_date = v_today;

  if not found then
    v_note := coalesce(
      nullif(trim(coalesce(p_note_override, '')), ''),
      format('Guardian notified (%s)', v_clock)
    );
    insert into public.attendance (
      student_id, attendance_date, presence, status, notes, recap_status, parent_notified_at
    ) values (
      p_student_id, v_today, 'Absent', 'Awaiting QR', v_note, 'Needs Review', v_now
    );
  else
    v_note := coalesce(
      nullif(trim(coalesce(p_note_override, '')), ''),
      case
        when v_existing.notes like '%Guardian notified%' then v_existing.notes
        when coalesce(v_existing.notes, '') = '' then format('Guardian notified (%s)', v_clock)
        else format('%s · Guardian notified (%s)', v_existing.notes, v_clock)
      end
    );
    update public.attendance
    set parent_notified_at = v_now,
        notes = v_note
    where id = v_existing.id;
  end if;

  return v_now;
end;
$$;

grant execute on function public.notify_guardian(uuid, text) to authenticated;

create or replace function public.approve_recap(p_student_ids uuid[])
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_today date;
  v_staff_id uuid := public.current_staff_id();
  v_count int := 0;
begin
  if not public.is_staff() then
    raise exception 'Only staff can approve attendance recaps';
  end if;

  select coalesce(timezone, 'Asia/Jakarta') into v_tz from public.gate where id = 1;
  v_today := (now() at time zone coalesce(v_tz, 'Asia/Jakarta'))::date;

  update public.attendance
  set recap_status = 'Approved',
      approved_by = v_staff_id,
      approved_at = now()
  where attendance_date = v_today
    and student_id = any(coalesce(p_student_ids, array[]::uuid[]));
  get diagnostics v_count = row_count;

  return v_count;
end;
$$;

grant execute on function public.approve_recap(uuid[]) to authenticated;

create or replace function public.update_bell_schedule(
  p_bell_start_min int,
  p_bell_grace_min int,
  p_alpha_cutoff_min int,
  p_recalculate_today boolean default true
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_today date;
  v_cutoff_min int := p_bell_start_min + p_bell_grace_min;
begin
  if not public.is_staff() then
    raise exception 'Only staff can update bell schedule';
  end if;

  update public.gate
  set bell_start_min = p_bell_start_min,
      bell_grace_min = p_bell_grace_min,
      alpha_cutoff_min = p_alpha_cutoff_min
  where id = 1
  returning timezone into v_tz;

  v_tz := coalesce(v_tz, 'Asia/Jakarta');
  v_today := (now() at time zone v_tz)::date;

  if p_recalculate_today then
    update public.attendance a
    set status = case
          when (
            extract(hour from (a.check_in_at at time zone v_tz))::int * 60
            + extract(minute from (a.check_in_at at time zone v_tz))::int
          ) > v_cutoff_min then 'Late Check-in'
          else 'Punctual'
        end,
        notes = case
          when (
            extract(hour from (a.check_in_at at time zone v_tz))::int * 60
            + extract(minute from (a.check_in_at at time zone v_tz))::int
          ) > v_cutoff_min then format(
            'Arrived %s mins after cutoff · %s',
            (extract(hour from (a.check_in_at at time zone v_tz))::int * 60
             + extract(minute from (a.check_in_at at time zone v_tz))::int) - v_cutoff_min,
            a.last_station
          )
          else format('On schedule · %s', a.last_station)
        end
    where a.attendance_date = v_today
      and a.presence = 'Check-In'
      and a.check_in_at is not null
      and a.status not in ('Excused', 'Sick Leave');
  end if;
end;
$$;

grant execute on function public.update_bell_schedule(int, int, int, boolean) to authenticated;

-- 5. Storage bucket leave-attachments (private, 5 MiB, images + PDF)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'leave-attachments',
  'leave-attachments',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];

drop policy if exists "student_upload_own_leave_attachment" on storage.objects;
create policy "student_upload_own_leave_attachment" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'leave-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "student_read_own_leave_attachment" on storage.objects;
create policy "student_read_own_leave_attachment" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'leave-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "staff_all_leave_attachments" on storage.objects;
create policy "staff_all_leave_attachments" on storage.objects
  for all to authenticated
  using (bucket_id = 'leave-attachments' and public.is_staff())
  with check (bucket_id = 'leave-attachments' and public.is_staff());

-- 6. Realtime publications for classes, gate, and students
do $$
begin
  alter publication supabase_realtime add table public.classes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.gate;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.students;
exception when duplicate_object then null;
end $$;
