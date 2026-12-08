-- ============================================================================
-- HelloSense Security & Status Hardening
--   1. Lock public.is_staff() strictly to active rows in public.staff
--   2. Prevent authenticated/anon REST reads of gate.signing_secret
--   3. Block non-Active students (Suspended + Graduated) in submit_scan()
-- ============================================================================

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.staff
    where auth_user_id = auth.uid()
      and is_active = true
  );
$$;

revoke select on public.gate from authenticated, anon;
grant select (
  id, station_code, name, zone, location, qr_mode, refresh_interval_sec,
  direction_mode, status, latency_ms, bell_start_min, bell_grace_min,
  alpha_cutoff_min, bell_end_min, timezone, updated_at
) on public.gate to authenticated;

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
        v_gate.station_code || '|' || p_qr_nonce || '|' || floor(extract(epoch from p_qr_expires_at))::bigint::text,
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

  if v_student.account_status <> 'Active' then
    insert into public.scans (
      student_id, scanned_student_code, student_name,
      station_code, station_name, zone, direction, scan_method, result
    ) values (
      v_student.id, v_student.student_code, v_student.name,
      v_gate.station_code, v_gate.name, v_gate.zone,
      'Denied', p_scan_method, 'Denied - Suspended Account'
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
