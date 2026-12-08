-- ============================================================================
-- HelloSense Student QR Attendance — Seed Data (matches initial school setup)
-- ============================================================================

-- 0. School Classes
insert into public.classes (
  name, short_label, homeroom_teacher, room
) values
  ('Grade 12 · Science', '12·Sci', 'Ms. Sarah Jenkins', 'Room 301'),
  ('Grade 11 · Science', '11·Sci', 'Mr. David Kim',     'Room 204'),
  ('Grade 11 · Arts',    '11·Art', 'Ms. Clara Hayes',   'Studio 102'),
  ('Grade 10 · Science', '10·Sci', 'Mr. Omar Patel',    'Room 108'),
  ('Grade 12 · Social',  '12·Soc', 'Ms. Hannah Brooks', 'Room 305')
on conflict (name) do nothing;

-- 1. Staff (Admin, Coordinator & Homeroom Teachers)
insert into public.staff (
  name, email, role, homeroom_class, room, portrait_seed, gender, is_active
) values
  ('Ms. Sarah Jenkins', 'admin@school.edu',         'Admin',            null,                 'Main Office', 3, 'Female', true),
  ('David Kim',         'david.kim@school.edu',     'Coordinator',      'Grade 11 · Science', 'Room 204',    2, 'Male',   true),
  ('Ms. Clara Hayes',   'clara.hayes@school.edu',   'Homeroom Teacher', 'Grade 11 · Arts',    'Studio 102',  4, 'Female', true),
  ('Mr. Omar Patel',    'omar.patel@school.edu',    'Homeroom Teacher', 'Grade 10 · Science', 'Room 108',    7, 'Male',   true),
  ('Ms. Hannah Brooks', 'hannah.brooks@school.edu', 'Homeroom Teacher', 'Grade 12 · Social',  'Room 305',    8, 'Female', true)
on conflict (email) do nothing;

-- 2. Single School Gate Config (07:00 bell + 12:00 Alpha cutoff)
insert into public.gate (
  id, station_code, name, zone, location, qr_mode, refresh_interval_sec,
  direction_mode, status, latency_ms, bell_start_min, bell_grace_min, alpha_cutoff_min, bell_end_min, timezone
) values (
  1, 'MAIN-A1', 'Main Gate QR A1', 'Main Gate', 'North School Entrance',
  'Dynamic 5s', 5, 'Entry Gate', 'Online', 32, 420, 0, 720, 900, 'Asia/Jakarta'
)
on conflict (id) do update set
  station_code = excluded.station_code,
  name = excluded.name,
  zone = excluded.zone,
  location = excluded.location,
  qr_mode = excluded.qr_mode,
  refresh_interval_sec = excluded.refresh_interval_sec,
  status = excluded.status,
  bell_start_min = excluded.bell_start_min,
  bell_grace_min = excluded.bell_grace_min,
  alpha_cutoff_min = excluded.alpha_cutoff_min,
  bell_end_min = excluded.bell_end_min,
  timezone = excluded.timezone;

-- 3. Students (10 Initial Students)
insert into public.students (
  student_code, name, homeroom, class_group, email, guardian_name, guardian_phone,
  portrait_seed, gender, account_status, allowed_zones
) values
  ('STD2026101', 'Maria Moore',     'Grade 12 · Science', 'Grade 12 · Science', 'maria.moore@school.edu',     'Linda Moore',      '(555) 201-4812', 1,  'Female', 'Active',    array['Main Gate']),
  ('STD2026102', 'Stephen Wong',    'Grade 11 · Science', 'Grade 11 · Science', 'stephen.wong@school.edu',    'Mei Wong',         '(555) 204-8391', 2,  'Male',   'Active',    array['Main Gate']),
  ('STD2026103', 'Rebecca Miller',  'Grade 12 · Science', 'Grade 12 · Science', 'rebecca.miller@school.edu',  'Thomas Miller',    '(555) 318-2210', 3,  'Female', 'Active',    array['Main Gate']),
  ('STD2026104', 'Elena Vance',     'Grade 11 · Arts',    'Grade 11 · Arts',    'elena.vance@school.edu',     'Victor Vance',     '(555) 482-9914', 4,  'Female', 'Active',    array['Main Gate']),
  ('STD2026105', 'Marcus Bell',     'Grade 12 · Science', 'Grade 12 · Science', 'marcus.bell@school.edu',     'Angela Bell',      '(555) 619-7430', 5,  'Male',   'Active',    array['Main Gate']),
  ('STD2026106', 'Priya Nair',      'Grade 11 · Arts',    'Grade 11 · Arts',    'priya.nair@school.edu',      'Ananya Nair',      '(555) 745-1028', 6,  'Female', 'Active',    array['Main Gate']),
  ('STD2026107', 'Daniel Park',     'Grade 10 · Science', 'Grade 10 · Science', 'daniel.park@school.edu',     'Jisoo Park',       '(555) 832-6645', 7,  'Male',   'Active',    array['Main Gate']),
  ('STD2026108', 'Sophia Martinez', 'Grade 12 · Social',  'Grade 12 · Social',  'sophia.martinez@school.edu', 'Elena Martinez',   '(555) 912-3044', 8,  'Female', 'Suspended', array['Main Gate']),
  ('STD2026109', 'Lucas Chen',      'Grade 11 · Science', 'Grade 11 · Science', 'lucas.chen@school.edu',      'Wei Chen',         '(555) 390-5571', 9,  'Male',   'Active',    array['Main Gate']),
  ('STD2026110', 'Liam O''Connor',  'Grade 10 · Science', 'Grade 10 · Science', 'liam.oconnor@school.edu',    'Patrick O''Connor','(555) 504-1187', 10, 'Male',   'Active',    array['Main Gate'])
on conflict (student_code) do nothing;

-- 4. Today's Attendance
insert into public.attendance (
  student_id, attendance_date, presence, status, check_in_at, last_station, notes, recap_status
)
select
  s.id,
  current_date,
  v.presence,
  v.status,
  case when v.check_in_time is not null then ((current_date + v.check_in_time) at time zone 'Asia/Jakarta') else null end,
  'Main Gate QR A1',
  v.notes,
  v.recap_status
from (values
  ('STD2026101', 'Check-In', 'Late Check-in', time '07:12:00', 'Arrived 12 mins late · Main Gate QR A1',     'QR Verified'),
  ('STD2026102', 'Absent',   'Awaiting QR',   null,            'Pending Sick Leave · awaiting review',        'Needs Review'),
  ('STD2026103', 'Check-In', 'Punctual',      time '06:45:00', 'On schedule · Main Gate QR A1',              'QR Verified'),
  ('STD2026104', 'Check-In', 'Excused',       time '06:58:00', 'School debate competition · Afternoon pass',  'Approved'),
  ('STD2026105', 'Check-In', 'Punctual',      time '06:44:00', 'Early QR check-in · Main Gate QR A1',         'QR Verified'),
  ('STD2026106', 'Check-In', 'Punctual',      time '06:50:00', 'On schedule · Main Gate QR A1',              'Approved'),
  ('STD2026107', 'Check-In', 'Punctual',      time '06:42:00', 'Morning check-in · Main Gate QR A1',          'Needs Review'),
  ('STD2026108', 'Absent',   'Alpha',         null,            'Did not check in · No sick or izin notice',   'Needs Review'),
  ('STD2026109', 'Check-In', 'Punctual',      time '06:51:00', 'Verified QR check-in · Main Gate QR A1',      'Approved'),
  ('STD2026110', 'Check-In', 'Punctual',      time '06:40:00', 'Verified QR check-in · Main Gate QR A1',      'QR Verified')
) as v(code, presence, status, check_in_time, notes, recap_status)
join public.students s on s.student_code = v.code
on conflict (student_id, attendance_date) do nothing;

-- 5. Scans (Today's Gate Feed — idempotent on empty table)
insert into public.scans (
  student_id, scanned_student_code, student_name, station_code, station_name,
  zone, direction, scan_method, result, scanned_at
)
select
  s.id,
  v.code,
  v.student_name,
  'MAIN-A1',
  'Main Gate QR A1',
  'Main Gate',
  v.direction,
  'Mobile App',
  v.result,
  ((current_date + v.scan_time) at time zone 'Asia/Jakarta')
from (values
  ('STD2026109', 'Lucas Chen',            'Check-In', 'Granted',             time '06:51:00'),
  ('UNKNOWN',    'Expired QR Screenshot', 'Denied',   'Denied - Expired QR', time '07:14:00'),
  ('STD2026101', 'Maria Moore',           'Check-In', 'Granted',             time '07:12:00'),
  ('STD2026104', 'Elena Vance',           'Check-In', 'Granted',             time '06:58:00'),
  ('STD2026103', 'Rebecca Miller',        'Check-In', 'Granted',             time '06:45:00'),
  ('STD2026105', 'Marcus Bell',           'Check-In', 'Granted',             time '06:44:00'),
  ('STD2026107', 'Daniel Park',           'Check-In', 'Granted',             time '06:42:00')
) as v(code, student_name, direction, result, scan_time)
left join public.students s on s.student_code = v.code
where not exists (select 1 from public.scans limit 1);

-- 6. Leaves (idempotent on empty table)
insert into public.leaves (
  student_id, leave_type, start_date, end_date, date_range_label, days, reason, approval_status
)
select
  s.id,
  v.leave_type,
  v.start_date,
  v.end_date,
  v.date_range_label,
  v.days,
  v.reason,
  v.approval_status
from (values
  ('STD2026102', 'Sick Leave',      current_date - 1, current_date,     'Dec 06 – Dec 08',     3.0, 'Fever & doctor rest note submitted by parent', 'Pending'),
  ('STD2026106', 'Sick Leave',      current_date - 4, current_date - 4, 'Dec 03',              1.0, 'Dental appointment & recovery',                'Approved'),
  ('STD2026104', 'School Activity', current_date,     current_date,     'Dec 08 (Afternoon)',  0.5, 'Inter-school debate competition',              'Pending')
) as v(code, leave_type, start_date, end_date, date_range_label, days, reason, approval_status)
join public.students s on s.student_code = v.code
where not exists (select 1 from public.leaves limit 1);
