import type { AttendanceHistoryDbRow } from '@/lib/supabaseMappers';
import type {
  BellSchedule,
  LeaveRequest,
  QrScanEvent,
  QrStation,
  SchoolClass,
  StaffMember,
  Student,
} from '@/types/attendance';

export interface DemoDashboardSnapshot {
  activeStaff: StaffMember;
  staff: StaffMember[];
  classes: SchoolClass[];
  students: Student[];
  station: QrStation;
  bellSchedule: BellSchedule;
  events: QrScanEvent[];
  leaveRequests: LeaveRequest[];
  historyRows: AttendanceHistoryDbRow[];
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortMonthDay(date: Date): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' }).format(date);
}

function toWibIso(dateKey: string, hh: number, mm: number): string {
  return `${dateKey}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+07:00`;
}

function formatClock12(hh: number, mm: number): string {
  const period = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${period}`;
}

export function buildDemoQrPayload(station?: QrStation) {
  const interval = Math.max(5, station?.refreshIntervalSec || 5);
  const expiresAt = new Date(Date.now() + interval * 1000).toISOString();
  const token = `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return {
    app: 'hellosense' as const,
    station_id: 'st-a1' as const,
    station_code: 'MAIN-A1',
    location: station?.name ?? 'Main Gate QR A1',
    token,
    expires_at: expiresAt,
    sig: 'demo-preview-signature',
    qr_mode: station?.qrMode ?? 'Dynamic 5s',
    refresh_interval_sec: interval,
  };
}

export function createDemoDashboardSnapshot(): DemoDashboardSnapshot {
  const now = new Date();
  const todayKey = formatDateKey(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowKey = formatDateKey(tomorrow);

  const demoAdmin: StaffMember = {
    id: 'demo-staff-1',
    name: 'Raka Pratama (Demo)',
    email: 'demo@hellosense.sch.id',
    role: 'Admin',
    portraitSeed: 4,
    gender: 'Male',
  };

  const staff: StaffMember[] = [
    demoAdmin,
    {
      id: 'demo-staff-2',
      name: 'Nadia Kusuma',
      email: 'nadia.k@hellosense.sch.id',
      role: 'Coordinator',
      portraitSeed: 2,
      gender: 'Female',
    },
    {
      id: 'demo-staff-3',
      name: 'Budi Santoso',
      email: 'budi.s@hellosense.sch.id',
      role: 'Homeroom Teacher',
      portraitSeed: 7,
      gender: 'Male',
    },
    {
      id: 'demo-staff-4',
      name: 'Sari Wulandari',
      email: 'sari.w@hellosense.sch.id',
      role: 'Gate Officer',
      portraitSeed: 9,
      gender: 'Female',
    },
  ];

  const classes: SchoolClass[] = [
    {
      id: 'demo-cls-1',
      name: '12 PPLG',
      shortLabel: '12-PPLG',
      homeroomTeacher: 'Budi Santoso, S.Kom',
      room: 'Lab Software 1',
    },
    {
      id: 'demo-cls-2',
      name: '11 PPLG',
      shortLabel: '11-PPLG',
      homeroomTeacher: 'Nadia Kusuma, S.Pd',
      room: 'Lab Software 2',
    },
    {
      id: 'demo-cls-3',
      name: '10 PPLG',
      shortLabel: '10-PPLG',
      homeroomTeacher: 'Dewi Anggraini, M.Pd',
      room: 'Ruang 204',
    },
    {
      id: 'demo-cls-4',
      name: '12 RPL',
      shortLabel: '12-RPL',
      homeroomTeacher: 'Hendra Wijaya, S.T',
      room: 'Lab Jaringan 1',
    },
    {
      id: 'demo-cls-5',
      name: '11 RPL',
      shortLabel: '11-RPL',
      homeroomTeacher: 'Rina Marlina, S.Kom',
      room: 'Lab Jaringan 2',
    },
    {
      id: 'demo-cls-6',
      name: '12 GameDev',
      shortLabel: '12-GD',
      homeroomTeacher: 'Dimas Saputra, S.Ds',
      room: 'Studio Multimedia',
    },
  ];

  const seedRoster: Array<{
    code: string;
    name: string;
    classGroup: string;
    gender: 'Male' | 'Female';
    status: Student['status'];
    hh?: number;
    mm?: number;
    guardianName: string;
    guardianPhone: string;
    note: string;
  }> = [
    { code: 'STD2026101', name: 'Alya Putri Maharani', classGroup: '12 PPLG', gender: 'Female', status: 'Punctual', hh: 6, mm: 38, guardianName: 'Dian Maharani', guardianPhone: '0812-3456-7801', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026102', name: 'Rafi Ramadhan', classGroup: '12 PPLG', gender: 'Male', status: 'Punctual', hh: 6, mm: 42, guardianName: 'Agus Ramadhan', guardianPhone: '0812-3456-7802', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026103', name: 'Naila Azzahra', classGroup: '12 PPLG', gender: 'Female', status: 'Late Check-in', hh: 7, mm: 11, guardianName: 'Siti Azzahra', guardianPhone: '0812-3456-7803', note: 'Arrived after 07:00 bell · Main Gate QR A1' },
    { code: 'STD2026104', name: 'Bagas Mahendra', classGroup: '12 PPLG', gender: 'Male', status: 'Punctual', hh: 6, mm: 46, guardianName: 'Yudi Mahendra', guardianPhone: '0812-3456-7804', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026105', name: 'Keisha Larasati', classGroup: '11 PPLG', gender: 'Female', status: 'Punctual', hh: 6, mm: 35, guardianName: 'Lina Larasati', guardianPhone: '0812-3456-7805', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026106', name: 'Fajar Nugroho', classGroup: '11 PPLG', gender: 'Male', status: 'Sick Leave', guardianName: 'Tono Nugroho', guardianPhone: '0812-3456-7806', note: 'Surat keterangan dokter terverifikasi' },
    { code: 'STD2026107', name: 'Zahra Salsabila', classGroup: '11 PPLG', gender: 'Female', status: 'Punctual', hh: 6, mm: 49, guardianName: 'Rini Salsabila', guardianPhone: '0812-3456-7807', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026108', name: 'Ilham Prakoso', classGroup: '11 PPLG', gender: 'Male', status: 'Punctual', hh: 6, mm: 52, guardianName: 'Eko Prakoso', guardianPhone: '0812-3456-7808', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026109', name: 'Citra Kirana Dewi', classGroup: '10 PPLG', gender: 'Female', status: 'Punctual', hh: 6, mm: 40, guardianName: 'Wati Dewi', guardianPhone: '0812-3456-7809', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026110', name: 'Dimas Arya Pratama', classGroup: '10 PPLG', gender: 'Male', status: 'Awaiting QR', guardianName: 'Slamet Pratama', guardianPhone: '0812-3456-7810', note: 'Awaiting gate check-in' },
    { code: 'STD2026111', name: 'Salsa Nabila', classGroup: '10 PPLG', gender: 'Female', status: 'Punctual', hh: 6, mm: 44, guardianName: 'Yuni Nabila', guardianPhone: '0812-3456-7811', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026112', name: 'Kevin Alfarizi', classGroup: '10 PPLG', gender: 'Male', status: 'Late Check-in', hh: 7, mm: 14, guardianName: 'Bambang Alfarizi', guardianPhone: '0812-3456-7812', note: 'Arrived after 07:00 bell · Main Gate QR A1' },
    { code: 'STD2026113', name: 'Tiara Rahmawati', classGroup: '12 RPL', gender: 'Female', status: 'Punctual', hh: 6, mm: 37, guardianName: 'Nur Rahmawati', guardianPhone: '0812-3456-7813', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026114', name: 'Reza Kurniawan', classGroup: '12 RPL', gender: 'Male', status: 'Excused', guardianName: 'Hadi Kurniawan', guardianPhone: '0812-3456-7814', note: 'Izin Lomba LKS Provinsi' },
    { code: 'STD2026115', name: 'Aulia Fitriani', classGroup: '12 RPL', gender: 'Female', status: 'Punctual', hh: 6, mm: 47, guardianName: 'Mega Fitriani', guardianPhone: '0812-3456-7815', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026116', name: 'Farhan Syahputra', classGroup: '12 RPL', gender: 'Male', status: 'Punctual', hh: 6, mm: 51, guardianName: 'Dedi Syahputra', guardianPhone: '0812-3456-7816', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026117', name: 'Putri Amanda', classGroup: '11 RPL', gender: 'Female', status: 'Punctual', hh: 6, mm: 43, guardianName: 'Dewi Amanda', guardianPhone: '0812-3456-7817', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026118', name: 'Naufal Hakim', classGroup: '11 RPL', gender: 'Male', status: 'Alpha', guardianName: 'Arif Hakim', guardianPhone: '0812-3456-7818', note: 'Did not check in before cutoff' },
    { code: 'STD2026119', name: 'Intan Permata', classGroup: '11 RPL', gender: 'Female', status: 'Punctual', hh: 6, mm: 39, guardianName: 'Lestari Permata', guardianPhone: '0812-3456-7819', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026120', name: 'Rizky Aditya', classGroup: '11 RPL', gender: 'Male', status: 'Punctual', hh: 6, mm: 54, guardianName: 'Wahyu Aditya', guardianPhone: '0812-3456-7820', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026121', name: 'Gita Safitri', classGroup: '12 GameDev', gender: 'Female', status: 'Punctual', hh: 6, mm: 41, guardianName: 'Sri Safitri', guardianPhone: '0812-3456-7821', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026122', name: 'Arjun Wibowo', classGroup: '12 GameDev', gender: 'Male', status: 'Punctual', hh: 6, mm: 45, guardianName: 'Joko Wibowo', guardianPhone: '0812-3456-7822', note: 'On schedule · Main Gate QR A1' },
    { code: 'STD2026123', name: 'Clara Natasya', classGroup: '12 GameDev', gender: 'Female', status: 'Late Check-in', hh: 7, mm: 8, guardianName: 'Rina Natasya', guardianPhone: '0812-3456-7823', note: 'Arrived after 07:00 bell · Main Gate QR A1' },
    { code: 'STD2026124', name: 'Yoga Pratama', classGroup: '12 GameDev', gender: 'Male', status: 'Punctual', hh: 6, mm: 48, guardianName: 'Anton Pratama', guardianPhone: '0812-3456-7824', note: 'On schedule · Main Gate QR A1' },
  ];

  const students: Student[] = seedRoster.map((item, index) => {
    const isCheckedIn = item.status === 'Punctual' || item.status === 'Late Check-in';
    const timeLabel =
      isCheckedIn && item.hh !== undefined && item.mm !== undefined
        ? formatClock12(item.hh, item.mm)
        : '—';
    return {
      id: `demo-std-${index + 1}`,
      studentCode: item.code,
      name: item.name,
      homeroom: `${item.classGroup} · Homeroom`,
      classGroup: item.classGroup,
      email: `${item.code.toLowerCase()}@siswa.hellosense.sch.id`,
      guardianName: item.guardianName,
      guardianPhone: item.guardianPhone,
      portraitSeed: (index % 12) + 1,
      gender: item.gender,
      accountStatus: 'Active',
      allowedZones: ['Main Gate'],
      presence: isCheckedIn ? 'Check-In' : 'Absent',
      checkInTime: timeLabel,
      status: item.status,
      notes: item.note,
      lastStation: 'Main Gate QR A1',
      lastScanTime: isCheckedIn ? timeLabel : '—',
      presentDays: isCheckedIn ? 18 - (index % 3) : 15 - (index % 2),
      lateCountMonth: item.status === 'Late Check-in' ? 2 : index % 5 === 0 ? 1 : 0,
      recapStatus:
        item.status === 'Alpha' || item.status === 'Awaiting QR'
          ? 'Needs Review'
          : item.status === 'Sick Leave' || item.status === 'Excused'
            ? 'Approved'
            : 'QR Verified',
    };
  });

  const events: QrScanEvent[] = students
    .filter((s) => s.presence === 'Check-In')
    .map((s, idx) => ({
      id: `demo-scan-${idx + 1}`,
      timeLabel: s.checkInTime,
      dateLabel: 'Today',
      stationCode: 'MAIN-A1',
      studentId: s.id,
      studentName: s.name,
      studentCode: s.studentCode,
      stationId: 'st-a1',
      stationName: 'Main Gate QR A1',
      zone: 'Main Gate',
      direction: 'Check-In',
      scanMethod: 'Mobile App',
      result: 'Granted',
    }));

  events.splice(2, 0, {
    id: 'demo-scan-denied-1',
    timeLabel: '07:04 AM',
    dateLabel: 'Today',
    stationCode: 'MAIN-A1',
    studentId: null,
    studentName: 'Expired QR Screenshot',
    studentCode: 'UNKNOWN',
    stationId: 'st-a1',
    stationName: 'Main Gate QR A1',
    zone: 'Main Gate',
    direction: 'Denied',
    scanMethod: 'Mobile App',
    result: 'Denied - Expired QR',
  });

  const grantedCount = events.filter((e) => e.result === 'Granted').length;
  const station: QrStation = {
    id: 'st-a1',
    name: 'Main Gate QR A1',
    zone: 'Main Gate',
    location: 'Main School Entrance Lobby',
    qrMode: 'Dynamic 5s',
    refreshIntervalSec: 5,
    scanSuccessRate: Number(((grantedCount / Math.max(1, events.length)) * 100).toFixed(1)),
    status: 'Online',
    latencyMs: 28,
    scansToday: events.length,
    directionMode: 'Entry Gate',
  };

  const leaveRequests: LeaveRequest[] = [
    {
      id: 'demo-leave-1',
      studentId: students[5].id,
      studentName: students[5].name,
      studentCode: students[5].studentCode,
      homeroom: students[5].homeroom,
      classGroup: students[5].classGroup,
      portraitSeed: students[5].portraitSeed,
      gender: students[5].gender,
      leaveType: 'Sick Leave',
      startDate: todayKey,
      endDate: tomorrowKey,
      dateRange: `${formatShortMonthDay(now)} – ${formatShortMonthDay(tomorrow)}`,
      days: 2,
      reason: 'Demam tinggi, melampirkan surat istirahat dokter dari klinik.',
      attachmentName: 'surat-dokter-fajar.jpg',
      approvalStatus: 'Approved',
    },
    {
      id: 'demo-leave-2',
      studentId: students[13].id,
      studentName: students[13].name,
      studentCode: students[13].studentCode,
      homeroom: students[13].homeroom,
      classGroup: students[13].classGroup,
      portraitSeed: students[13].portraitSeed,
      gender: students[13].gender,
      leaveType: 'School Activity',
      startDate: todayKey,
      endDate: todayKey,
      dateRange: formatShortMonthDay(now),
      days: 1,
      reason: 'Mewakili sekolah dalam lomba LKS Web Technologies tingkat provinsi.',
      attachmentName: 'surat-tugas-lks.pdf',
      approvalStatus: 'Approved',
    },
    {
      id: 'demo-leave-3',
      studentId: students[9].id,
      studentName: students[9].name,
      studentCode: students[9].studentCode,
      homeroom: students[9].homeroom,
      classGroup: students[9].classGroup,
      portraitSeed: students[9].portraitSeed,
      gender: students[9].gender,
      leaveType: 'Excused Leave',
      startDate: todayKey,
      endDate: tomorrowKey,
      dateRange: `${formatShortMonthDay(now)} – ${formatShortMonthDay(tomorrow)}`,
      days: 2,
      reason: 'Keperluan keluarga mendesak di luar kota.',
      attachmentName: 'surat-orang-tua-dimas.jpg',
      approvalStatus: 'Pending',
    },
    {
      id: 'demo-leave-4',
      studentId: students[17].id,
      studentName: students[17].name,
      studentCode: students[17].studentCode,
      homeroom: students[17].homeroom,
      classGroup: students[17].classGroup,
      portraitSeed: students[17].portraitSeed,
      gender: students[17].gender,
      leaveType: 'Sick Leave',
      startDate: todayKey,
      endDate: todayKey,
      dateRange: formatShortMonthDay(now),
      days: 1,
      reason: 'Flu dan batuk sejak semalam, istirahat di rumah.',
      attachmentName: 'bukti-klinik-naufal.jpg',
      approvalStatus: 'Pending',
    },
  ];

  // Build 14 days of realistic historical attendance rows for charts & recap
  const historyRows: AttendanceHistoryDbRow[] = [];
  for (let offset = 0; offset < 14; offset += 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - offset);
    if (offset > 0 && (day.getDay() === 0 || day.getDay() === 6)) continue;
    const dateKey = formatDateKey(day);

    students.forEach((st, idx) => {
      if (offset === 0) {
        const seed = seedRoster[idx];
        const isCheckedIn = st.presence === 'Check-In';
        historyRows.push({
          student_id: st.id,
          attendance_date: dateKey,
          presence: st.presence,
          status: st.status,
          check_in_at:
            isCheckedIn && seed.hh !== undefined && seed.mm !== undefined
              ? toWibIso(dateKey, seed.hh, seed.mm)
              : null,
          last_station: 'Main Gate QR A1',
          notes: st.notes,
          recap_status: st.recapStatus,
        });
        return;
      }

      const hash = (idx * 7 + offset * 13) % 23;
      if (hash === 0) {
        historyRows.push({
          student_id: st.id,
          attendance_date: dateKey,
          presence: 'Absent',
          status: 'Sick Leave',
          check_in_at: null,
          last_station: 'Main Gate QR A1',
          notes: 'Surat keterangan sakit terverifikasi',
          recap_status: 'Approved',
        });
      } else if (hash === 1) {
        historyRows.push({
          student_id: st.id,
          attendance_date: dateKey,
          presence: 'Absent',
          status: 'Excused',
          check_in_at: null,
          last_station: 'Main Gate QR A1',
          notes: 'Izin kegiatan sekolah',
          recap_status: 'Approved',
        });
      } else if (hash === 2) {
        historyRows.push({
          student_id: st.id,
          attendance_date: dateKey,
          presence: 'Absent',
          status: 'Alpha',
          check_in_at: null,
          last_station: 'Main Gate QR A1',
          notes: 'Did not check in before cutoff',
          recap_status: 'Needs Review',
        });
      } else if (hash === 3 || hash === 4) {
        historyRows.push({
          student_id: st.id,
          attendance_date: dateKey,
          presence: 'Check-In',
          status: 'Late Check-in',
          check_in_at: toWibIso(dateKey, 7, 5 + ((idx + offset) % 14)),
          last_station: 'Main Gate QR A1',
          notes: 'Arrived after 07:00 bell · Main Gate QR A1',
          recap_status: 'QR Verified',
        });
      } else {
        historyRows.push({
          student_id: st.id,
          attendance_date: dateKey,
          presence: 'Check-In',
          status: 'Punctual',
          check_in_at: toWibIso(dateKey, 6, 34 + ((idx * 3 + offset * 2) % 23)),
          last_station: 'Main Gate QR A1',
          notes: 'On schedule · Main Gate QR A1',
          recap_status: 'QR Verified',
        });
      }
    });
  }

  return {
    activeStaff: demoAdmin,
    staff,
    classes,
    students,
    station,
    bellSchedule: {
      startTimeMin: 7 * 60,
      graceMinutes: 0,
      alphaCutoffMin: 12 * 60,
    },
    events,
    leaveRequests,
    historyRows,
  };
}
