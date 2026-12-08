-- ============================================================================
-- HelloSense Student QR Attendance — Seed Data
-- Classes:
--   10 PPLG 1 (12), 10 PPLG 2 (10), 11 RPL (11),
--   11 GameDev (9), 12 RPL (10), 12 GameDev (10)  => Total 62 students
-- ============================================================================

-- 0. School Classes (6 Classes across Grade 10, 11, 12)
insert into public.classes (
  name, short_label, homeroom_teacher, room
) values
  ('10 PPLG 1',  '10·PLG1', 'Mr. Omar Patel',    'Lab PPLG 1'),
  ('10 PPLG 2',  '10·PLG2', 'Ms. Sarah Jenkins', 'Lab PPLG 2'),
  ('11 RPL',     '11·RPL',  'Mr. David Kim',     'Lab RPL 1'),
  ('11 GameDev', '11·GDev', 'Ms. Clara Hayes',   'Studio GameDev 1'),
  ('12 RPL',     '12·RPL',  'Ms. Hannah Brooks', 'Lab RPL 2'),
  ('12 GameDev', '12·GDev', 'Mr. David Kim',     'Studio GameDev 2')
on conflict (name) do update set
  short_label = excluded.short_label,
  homeroom_teacher = excluded.homeroom_teacher,
  room = excluded.room;

-- 1. Staff (Admin, Coordinator & Homeroom Teachers)
insert into public.staff (
  name, email, role, homeroom_class, room, portrait_seed, gender, is_active
) values
  ('Ms. Sarah Jenkins', 'admin@school.edu',         'Admin',            null,         'Main Office',      3, 'Female', true),
  ('David Kim',         'david.kim@school.edu',     'Coordinator',      '11 RPL',     'Lab RPL 1',        2, 'Male',   true),
  ('Ms. Clara Hayes',   'clara.hayes@school.edu',   'Homeroom Teacher', '11 GameDev', 'Studio GameDev 1', 4, 'Female', true),
  ('Mr. Omar Patel',    'omar.patel@school.edu',    'Homeroom Teacher', '10 PPLG 1',  'Lab PPLG 1',       1, 'Male',   true),
  ('Ms. Hannah Brooks', 'hannah.brooks@school.edu', 'Homeroom Teacher', '12 RPL',     'Lab RPL 2',        5, 'Female', true)
on conflict (email) do update set
  homeroom_class = excluded.homeroom_class,
  room = excluded.room;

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

-- 3. Students (62 Students: 10 PPLG 1=12, 10 PPLG 2=10, 11 RPL=11, 11 GameDev=9, 12 RPL=10, 12 GameDev=10)
insert into public.students (
  student_code, name, homeroom, class_group, email, guardian_name, guardian_phone,
  portrait_seed, gender, account_status, allowed_zones
) values
  -- 10 PPLG 1 (12 students)
  ('STD2026101', 'Aditya Pratama',     '10 PPLG 1', '10 PPLG 1', 'aditya.pratama@school.edu',     'Hendra Pratama',   '0812-3401-1001', 1, 'Male',   'Active',    array['Main Gate']),
  ('STD2026102', 'Alya Rahmawati',     '10 PPLG 1', '10 PPLG 1', 'alya.rahmawati@school.edu',     'Dewi Rahmawati',   '0812-3401-1002', 1, 'Female', 'Active',    array['Main Gate']),
  ('STD2026103', 'Bima Nugroho',       '10 PPLG 1', '10 PPLG 1', 'bima.nugroho@school.edu',       'Agus Nugroho',     '0812-3401-1003', 2, 'Male',   'Active',    array['Main Gate']),
  ('STD2026104', 'Citra Lestari',      '10 PPLG 1', '10 PPLG 1', 'citra.lestari@school.edu',      'Sri Lestari',      '0812-3401-1004', 2, 'Female', 'Active',    array['Main Gate']),
  ('STD2026105', 'Dimas Saputra',      '10 PPLG 1', '10 PPLG 1', 'dimas.saputra@school.edu',      'Budi Saputra',     '0812-3401-1005', 3, 'Male',   'Active',    array['Main Gate']),
  ('STD2026106', 'Eka Putri Wulandari','10 PPLG 1', '10 PPLG 1', 'eka.wulandari@school.edu',      'Yanti Wulandari',  '0812-3401-1006', 3, 'Female', 'Active',    array['Main Gate']),
  ('STD2026107', 'Fajar Hidayat',      '10 PPLG 1', '10 PPLG 1', 'fajar.hidayat@school.edu',      'Taufik Hidayat',   '0812-3401-1007', 4, 'Male',   'Active',    array['Main Gate']),
  ('STD2026108', 'Gita Permatasari',   '10 PPLG 1', '10 PPLG 1', 'gita.permatasari@school.edu',   'Rina Permata',     '0812-3401-1008', 4, 'Female', 'Active',    array['Main Gate']),
  ('STD2026109', 'Hafiz Ramadhan',     '10 PPLG 1', '10 PPLG 1', 'hafiz.ramadhan@school.edu',     'Irfan Ramadhan',   '0812-3401-1009', 5, 'Male',   'Active',    array['Main Gate']),
  ('STD2026110', 'Intan Maharani',     '10 PPLG 1', '10 PPLG 1', 'intan.maharani@school.edu',     'Sari Maharani',    '0812-3401-1010', 5, 'Female', 'Active',    array['Main Gate']),
  ('STD2026111', 'Joko Susilo',        '10 PPLG 1', '10 PPLG 1', 'joko.susilo@school.edu',        'Slamet Susilo',    '0812-3401-1011', 1, 'Male',   'Active',    array['Main Gate']),
  ('STD2026112', 'Kirana Azhari',      '10 PPLG 1', '10 PPLG 1', 'kirana.azhari@school.edu',      'Maya Azhari',      '0812-3401-1012', 1, 'Female', 'Active',    array['Main Gate']),

  -- 10 PPLG 2 (10 students)
  ('STD2026113', 'Bagas Kusuma',       '10 PPLG 2', '10 PPLG 2', 'bagas.kusuma@school.edu',       'Wahyu Kusuma',     '0813-3402-2001', 2, 'Male',   'Active',    array['Main Gate']),
  ('STD2026114', 'Bunga Safitri',      '10 PPLG 2', '10 PPLG 2', 'bunga.safitri@school.edu',      'Nur Safitri',      '0813-3402-2002', 2, 'Female', 'Active',    array['Main Gate']),
  ('STD2026115', 'Cahyo Wibowo',       '10 PPLG 2', '10 PPLG 2', 'cahyo.wibowo@school.edu',       'Santoso Wibowo',   '0813-3402-2003', 3, 'Male',   'Active',    array['Main Gate']),
  ('STD2026116', 'Dina Oktaviani',     '10 PPLG 2', '10 PPLG 2', 'dina.oktaviani@school.edu',     'Ratna Oktaviani',  '0813-3402-2004', 3, 'Female', 'Active',    array['Main Gate']),
  ('STD2026117', 'Erlangga Wijaya',    '10 PPLG 2', '10 PPLG 2', 'erlangga.wijaya@school.edu',    'Bambang Wijaya',   '0813-3402-2005', 4, 'Male',   'Active',    array['Main Gate']),
  ('STD2026118', 'Fanny Anggraini',    '10 PPLG 2', '10 PPLG 2', 'fanny.anggraini@school.edu',    'Lestari Anggraini','0813-3402-2006', 4, 'Female', 'Active',    array['Main Gate']),
  ('STD2026119', 'Galih Setiawan',     '10 PPLG 2', '10 PPLG 2', 'galih.setiawan@school.edu',     'Dedi Setiawan',    '0813-3402-2007', 5, 'Male',   'Active',    array['Main Gate']),
  ('STD2026120', 'Hana Kartika',       '10 PPLG 2', '10 PPLG 2', 'hana.kartika@school.edu',       'Wulan Kartika',    '0813-3402-2008', 5, 'Female', 'Active',    array['Main Gate']),
  ('STD2026121', 'Ilham Fauzi',        '10 PPLG 2', '10 PPLG 2', 'ilham.fauzi@school.edu',        'Rahman Fauzi',     '0813-3402-2009', 1, 'Male',   'Active',    array['Main Gate']),
  ('STD2026122', 'Jasmine Putri',      '10 PPLG 2', '10 PPLG 2', 'jasmine.putri@school.edu',      'Endah Putri',      '0813-3402-2010', 1, 'Female', 'Active',    array['Main Gate']),

  -- 11 RPL (11 students)
  ('STD2026123', 'Kevin Firmansyah',   '11 RPL',    '11 RPL',    'kevin.firmansyah@school.edu',   'Rudi Firmansyah',  '0815-3403-3001', 2, 'Male',   'Active',    array['Main Gate']),
  ('STD2026124', 'Laila Nurhaliza',    '11 RPL',    '11 RPL',    'laila.nurhaliza@school.edu',    'Siti Nurhaliza',   '0815-3403-3002', 5, 'Female', 'Active',    array['Main Gate']),
  ('STD2026125', 'Maulana Yusuf',      '11 RPL',    '11 RPL',    'maulana.yusuf@school.edu',      'Ahmad Yusuf',      '0815-3403-3003', 3, 'Male',   'Active',    array['Main Gate']),
  ('STD2026126', 'Nabila Khairunnisa', '11 RPL',    '11 RPL',    'nabila.khairunnisa@school.edu', 'Umi Khairunnisa',  '0815-3403-3004', 2, 'Female', 'Active',    array['Main Gate']),
  ('STD2026127', 'Oki Kurniawan',      '11 RPL',    '11 RPL',    'oki.kurniawan@school.edu',      'Eko Kurniawan',    '0815-3403-3005', 4, 'Male',   'Active',    array['Main Gate']),
  ('STD2026128', 'Putri Ayu Ningsih',  '11 RPL',    '11 RPL',    'putri.ningsih@school.edu',      'Indah Ningsih',    '0815-3403-3006', 3, 'Female', 'Active',    array['Main Gate']),
  ('STD2026129', 'Qori Maulana',       '11 RPL',    '11 RPL',    'qori.maulana@school.edu',       'Zainal Maulana',   '0815-3403-3007', 5, 'Male',   'Active',    array['Main Gate']),
  ('STD2026130', 'Rania Salsabila',    '11 RPL',    '11 RPL',    'rania.salsabila@school.edu',    'Fitri Salsabila',  '0815-3403-3008', 4, 'Female', 'Active',    array['Main Gate']),
  ('STD2026131', 'Satria Pamungkas',   '11 RPL',    '11 RPL',    'satria.pamungkas@school.edu',   'Heru Pamungkas',   '0815-3403-3009', 1, 'Male',   'Active',    array['Main Gate']),
  ('STD2026132', 'Tiara Puspita',      '11 RPL',    '11 RPL',    'tiara.puspita@school.edu',      'Nining Puspita',   '0815-3403-3010', 1, 'Female', 'Suspended', array['Main Gate']),
  ('STD2026133', 'Umar Faruq',         '11 RPL',    '11 RPL',    'umar.faruq@school.edu',         'Hasan Faruq',      '0815-3403-3011', 2, 'Male',   'Active',    array['Main Gate']),

  -- 11 GameDev (9 students)
  ('STD2026134', 'Vino Mahendra',      '11 GameDev','11 GameDev','vino.mahendra@school.edu',      'Gunawan Mahendra', '0817-3404-4001', 3, 'Male',   'Active',    array['Main Gate']),
  ('STD2026135', 'Winda Permata',      '11 GameDev','11 GameDev','winda.permata@school.edu',      'Murni Permata',    '0817-3404-4002', 2, 'Female', 'Active',    array['Main Gate']),
  ('STD2026136', 'Xavier Prakoso',     '11 GameDev','11 GameDev','xavier.prakoso@school.edu',     'Yudi Prakoso',     '0817-3404-4003', 4, 'Male',   'Active',    array['Main Gate']),
  ('STD2026137', 'Yulia Rahma',        '11 GameDev','11 GameDev','yulia.rahma@school.edu',        'Lina Rahma',       '0817-3404-4004', 5, 'Female', 'Active',    array['Main Gate']),
  ('STD2026138', 'Zaki Alamsyah',      '11 GameDev','11 GameDev','zaki.alamsyah@school.edu',      'Rizki Alamsyah',   '0817-3404-4005', 5, 'Male',   'Active',    array['Main Gate']),
  ('STD2026139', 'Anisa Febrianti',    '11 GameDev','11 GameDev','anisa.febrianti@school.edu',    'Tuti Febrianti',   '0817-3404-4006', 3, 'Female', 'Active',    array['Main Gate']),
  ('STD2026140', 'Bayu Segara',        '11 GameDev','11 GameDev','bayu.segara@school.edu',        'Surya Segara',     '0817-3404-4007', 1, 'Male',   'Active',    array['Main Gate']),
  ('STD2026141', 'Chika Aurelia',      '11 GameDev','11 GameDev','chika.aurelia@school.edu',      'Vivi Aurelia',     '0817-3404-4008', 4, 'Female', 'Active',    array['Main Gate']),
  ('STD2026142', 'Dafa Hakim',         '11 GameDev','11 GameDev','dafa.hakim@school.edu',         'Arif Hakim',       '0817-3404-4009', 2, 'Male',   'Active',    array['Main Gate']),

  -- 12 RPL (10 students)
  ('STD2026143', 'Farhan Akbar',       '12 RPL',    '12 RPL',    'farhan.akbar@school.edu',       'Jafar Akbar',      '0818-3405-5001', 3, 'Male',   'Active',    array['Main Gate']),
  ('STD2026144', 'Gisela Melinda',     '12 RPL',    '12 RPL',    'gisela.melinda@school.edu',     'Sinta Melinda',    '0818-3405-5002', 1, 'Female', 'Active',    array['Main Gate']),
  ('STD2026145', 'Haris Gunawan',      '12 RPL',    '12 RPL',    'haris.gunawan@school.edu',      'Anton Gunawan',    '0818-3405-5003', 4, 'Male',   'Active',    array['Main Gate']),
  ('STD2026146', 'Indriyani Sari',     '12 RPL',    '12 RPL',    'indriyani.sari@school.edu',     'Emi Sari',         '0818-3405-5004', 2, 'Female', 'Active',    array['Main Gate']),
  ('STD2026147', 'Kurnia Adi',         '12 RPL',    '12 RPL',    'kurnia.adi@school.edu',         'Teguh Adi',        '0818-3405-5005', 5, 'Male',   'Active',    array['Main Gate']),
  ('STD2026148', 'Larasati Dewi',      '12 RPL',    '12 RPL',    'larasati.dewi@school.edu',      'Ratih Dewi',       '0818-3405-5006', 3, 'Female', 'Active',    array['Main Gate']),
  ('STD2026149', 'Muhammad Iqbal',     '12 RPL',    '12 RPL',    'muhammad.iqbal@school.edu',     'Yusuf Iqbal',      '0818-3405-5007', 1, 'Male',   'Active',    array['Main Gate']),
  ('STD2026150', 'Nadia Safira',       '12 RPL',    '12 RPL',    'nadia.safira@school.edu',       'Hilda Safira',     '0818-3405-5008', 5, 'Female', 'Active',    array['Main Gate']),
  ('STD2026151', 'Pandu Hermawan',     '12 RPL',    '12 RPL',    'pandu.hermawan@school.edu',     'Didik Hermawan',   '0818-3405-5009', 2, 'Male',   'Active',    array['Main Gate']),
  ('STD2026152', 'Qisya Amalia',       '12 RPL',    '12 RPL',    'qisya.amalia@school.edu',       'Nora Amalia',      '0818-3405-5010', 4, 'Female', 'Active',    array['Main Gate']),

  -- 12 GameDev (10 students)
  ('STD2026153', 'Raka Aditya',        '12 GameDev','12 GameDev','raka.aditya@school.edu',        'Darmawan Aditya',  '0819-3406-6001', 3, 'Male',   'Active',    array['Main Gate']),
  ('STD2026154', 'Salma Azzahra',      '12 GameDev','12 GameDev','salma.azzahra@school.edu',      'Farida Azzahra',   '0819-3406-6002', 5, 'Female', 'Active',    array['Main Gate']),
  ('STD2026155', 'Tegar Sanjaya',      '12 GameDev','12 GameDev','tegar.sanjaya@school.edu',      'Heri Sanjaya',     '0819-3406-6003', 4, 'Male',   'Active',    array['Main Gate']),
  ('STD2026156', 'Vania Kusuma',       '12 GameDev','12 GameDev','vania.kusuma@school.edu',       'Lia Kusuma',       '0819-3406-6004', 1, 'Female', 'Active',    array['Main Gate']),
  ('STD2026157', 'Wildan Pratama',     '12 GameDev','12 GameDev','wildan.pratama@school.edu',     'Imam Pratama',     '0819-3406-6005', 5, 'Male',   'Active',    array['Main Gate']),
  ('STD2026158', 'Yasmine Zahra',      '12 GameDev','12 GameDev','yasmine.zahra@school.edu',      'Dina Zahra',       '0819-3406-6006', 2, 'Female', 'Active',    array['Main Gate']),
  ('STD2026159', 'Zulfikar Hakim',     '12 GameDev','12 GameDev','zulfikar.hakim@school.edu',     'Fadli Hakim',      '0819-3406-6007', 1, 'Male',   'Active',    array['Main Gate']),
  ('STD2026160', 'Aura Cantika',       '12 GameDev','12 GameDev','aura.cantika@school.edu',       'Sari Cantika',     '0819-3406-6008', 3, 'Female', 'Active',    array['Main Gate']),
  ('STD2026161', 'Bintang Permana',    '12 GameDev','12 GameDev','bintang.permana@school.edu',    'Andi Permana',     '0819-3406-6009', 2, 'Male',   'Suspended', array['Main Gate']),
  ('STD2026162', 'Clarissa Putri',     '12 GameDev','12 GameDev','clarissa.putri@school.edu',     'Mona Putri',       '0819-3406-6010', 4, 'Female', 'Active',    array['Main Gate'])
on conflict (student_code) do nothing;

-- 4. Today's Attendance across all 62 students
insert into public.attendance (
  student_id, attendance_date, presence, status, check_in_at, last_station, notes, recap_status
)
select
  s.id,
  current_date,
  case
    when s.account_status = 'Suspended' then 'Absent'
    when s.student_code in ('STD2026124', 'STD2026138', 'STD2026116') then 'Absent'
    when right(s.student_code, 2)::int % 11 = 0 then 'Absent'
    when right(s.student_code, 2)::int % 9 = 0 then 'Absent'
    else 'Check-In'
  end,
  case
    when s.account_status = 'Suspended' then 'Alpha'
    when s.student_code in ('STD2026124', 'STD2026138') then 'Sick Leave'
    when s.student_code = 'STD2026154' then 'Excused'
    when s.student_code = 'STD2026116' then 'Awaiting QR'
    when right(s.student_code, 2)::int % 11 = 0 then 'Awaiting QR'
    when right(s.student_code, 2)::int % 9 = 0 then 'Alpha'
    when right(s.student_code, 2)::int % 7 = 0 then 'Late Check-in'
    else 'Punctual'
  end,
  case
    when s.account_status = 'Suspended' then null
    when s.student_code in ('STD2026124', 'STD2026138', 'STD2026116') then null
    when right(s.student_code, 2)::int % 11 = 0 then null
    when right(s.student_code, 2)::int % 9 = 0 then null
    when right(s.student_code, 2)::int % 7 = 0
      then ((current_date + time '07:08:00' + ((right(s.student_code, 2)::int % 10) * interval '1 minute')) at time zone 'Asia/Jakarta')
    else ((current_date + time '06:35:00' + ((right(s.student_code, 2)::int % 22) * interval '1 minute')) at time zone 'Asia/Jakarta')
  end,
  'Main Gate QR A1',
  case
    when s.account_status = 'Suspended' then 'Account suspended · contact homeroom'
    when s.student_code in ('STD2026124', 'STD2026138') then 'Approved Sick Leave'
    when s.student_code = 'STD2026154' then 'Game Jam · School Activity pass'
    when s.student_code = 'STD2026116' then 'Pending LKS leave · awaiting review'
    when right(s.student_code, 2)::int % 11 = 0 then 'Awaiting gate check-in'
    when right(s.student_code, 2)::int % 9 = 0 then 'Did not check in before cutoff'
    when right(s.student_code, 2)::int % 7 = 0 then 'Arrived after 07:00 bell · Main Gate QR A1'
    else 'On schedule · Main Gate QR A1'
  end,
  case
    when s.student_code in ('STD2026124', 'STD2026138', 'STD2026154') then 'Approved'
    when s.student_code = 'STD2026116' then 'Needs Review'
    when right(s.student_code, 2)::int % 7 = 0 then 'Needs Review'
    when right(s.student_code, 2)::int % 9 = 0 then 'Needs Review'
    else 'QR Verified'
  end
from public.students s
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
  ('STD2026101', 'Aditya Pratama',       'Check-In', 'Granted',             time '06:41:00'),
  ('STD2026114', 'Bunga Safitri',        'Check-In', 'Granted',             time '06:49:00'),
  ('UNKNOWN',    'Expired QR Screenshot','Denied',   'Denied - Expired QR', time '07:05:00'),
  ('STD2026128', 'Putri Ayu Ningsih',    'Check-In', 'Granted',             time '07:12:00'),
  ('STD2026135', 'Winda Permata',        'Check-In', 'Granted',             time '06:44:00'),
  ('STD2026145', 'Haris Gunawan',        'Check-In', 'Granted',             time '06:40:00'),
  ('STD2026153', 'Raka Aditya',          'Check-In', 'Granted',             time '06:53:00')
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
  ('STD2026124', 'Sick Leave',      current_date,     current_date,     'Dec 08',             1.0, 'Demam tinggi & surat keterangan dokter', 'Approved'),
  ('STD2026138', 'Sick Leave',      current_date - 1, current_date,     'Dec 07 – Dec 08',    2.0, 'Istirahat sakit sesuai anjuran klinik',  'Approved'),
  ('STD2026116', 'School Activity', current_date,     current_date,     'Dec 08 (Lomba LKS)', 1.0, 'Mengikuti seleksi LKS Web Technology',   'Pending'),
  ('STD2026154', 'School Activity', current_date,     current_date,     'Dec 08 (Game Jam)',  1.0, 'Presentasi prototipe GameDev di aula',   'Approved')
) as v(code, leave_type, start_date, end_date, date_range_label, days, reason, approval_status)
join public.students s on s.student_code = v.code
where not exists (select 1 from public.leaves limit 1);
