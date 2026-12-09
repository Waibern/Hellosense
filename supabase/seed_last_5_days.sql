-- ============================================================================
-- HelloSense — Seed Data Absensi 5 Hari ke Belakang + Hari Ini (Fresh)
-- 1. Menghapus data attendance & scans HARI INI (Asia/Jakarta) lalu membuat baru
-- 2. Mengisi 5 hari ke belakang (current_date - 5 s/d -1) jika belum ada
-- ============================================================================

-- 1. Reset attendance & scans hari ini (WIB) supaya fresh
delete from public.attendance
where attendance_date = (now() at time zone 'Asia/Jakarta')::date;

delete from public.scans
where (scanned_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date;

-- 2. Isi attendance hari ini (offs = 0) + 5 hari ke belakang (offs = 1..5)
insert into public.attendance (
  student_id,
  attendance_date,
  presence,
  status,
  check_in_at,
  last_station,
  notes,
  recap_status
)
select
  s.id,
  d.att_date,
  case
    when s.account_status = 'Suspended' then 'Absent'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 19 = 0 then 'Absent'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 17 = 0 then 'Absent'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 11 = 0 then 'Absent'
    else 'Check-In'
  end as presence,
  case
    when s.account_status = 'Suspended' then 'Alpha'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 19 = 0 then 'Sick Leave'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 17 = 0 then 'Excused'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 11 = 0
      then case when d.day_offset = 0 then 'Awaiting QR' else 'Alpha' end
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset * 3) % 8 = 0 then 'Late Check-in'
    else 'Punctual'
  end as status,
  case
    when s.account_status = 'Suspended' then null
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 19 = 0 then null
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 17 = 0 then null
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 11 = 0 then null
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset * 3) % 8 = 0
      then (
        (
          d.att_date
          + time '07:05:00'
          + (((coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 14) * interval '1 minute')
        ) at time zone 'Asia/Jakarta'
      )
    else (
      (
        d.att_date
        + time '06:33:00'
        + (((coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset * 2) % 24) * interval '1 minute')
      ) at time zone 'Asia/Jakarta'
    )
  end as check_in_at,
  'Main Gate QR A1' as last_station,
  case
    when s.account_status = 'Suspended' then 'Account suspended · contact homeroom'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 19 = 0 then 'Surat keterangan sakit terverifikasi'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 17 = 0 then 'Izin kegiatan sekolah / keluarga'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 11 = 0
      then case when d.day_offset = 0 then 'Awaiting gate check-in' else 'Did not check in before cutoff' end
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset * 3) % 8 = 0 then 'Arrived after 07:00 bell · Main Gate QR A1'
    else 'On schedule · Main Gate QR A1'
  end as notes,
  case
    when s.account_status = 'Suspended' then 'Needs Review'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 19 = 0 then 'Approved'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 17 = 0 then 'Approved'
    when (coalesce(nullif(regexp_replace(s.student_code, '\D', '', 'g'), ''), '1')::int + d.day_offset) % 11 = 0 then 'Needs Review'
    else 'QR Verified'
  end as recap_status
from public.students s
cross join (
  select
    (((now() at time zone 'Asia/Jakarta')::date) - offs)::date as att_date,
    offs as day_offset
  from generate_series(0, 5) as offs
) d
on conflict (student_id, attendance_date) do nothing;

-- 3. Isi feed scan QR hari ini (WIB) untuk SETIAP siswa yang Check-In hari ini
insert into public.scans (
  student_id, scanned_student_code, student_name, station_code, station_name,
  zone, direction, scan_method, result, scanned_at
)
select
  s.id,
  s.student_code,
  s.name,
  'MAIN-A1',
  'Main Gate QR A1',
  'Main Gate',
  'Check-In',
  'Mobile App',
  'Granted',
  a.check_in_at
from public.attendance a
join public.students s on s.id = a.student_id
where a.attendance_date = (now() at time zone 'Asia/Jakarta')::date
  and a.presence = 'Check-In'
  and a.check_in_at is not null
  and not exists (
    select 1
    from public.scans sc
    where sc.student_id = a.student_id
      and (sc.scanned_at at time zone 'Asia/Jakarta')::date = a.attendance_date
      and sc.result = 'Granted'
  );

-- Tambah 1 log scan ditolak (Expired QR) untuk contoh kartu Pemindaian Ditolak
insert into public.scans (
  student_id, scanned_student_code, student_name, station_code, station_name,
  zone, direction, scan_method, result, scanned_at
)
select
  null,
  'UNKNOWN',
  'Expired QR Screenshot',
  'MAIN-A1',
  'Main Gate QR A1',
  'Main Gate',
  'Denied',
  'Mobile App',
  'Denied - Expired QR',
  (((now() at time zone 'Asia/Jakarta')::date + time '07:02:00') at time zone 'Asia/Jakarta')
where not exists (
  select 1
  from public.scans sc
  where sc.scanned_student_code = 'UNKNOWN'
    and (sc.scanned_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date
);
