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

test('chart aggregators return structured buckets from historical attendance without seed data', () => {
  const throughput = computeGateThroughputSeries([]);
  assert.equal(throughput.length, 7);
  assert.equal(throughput[0].hour, '06:00');
  assert.equal(throughput[1].windowLabel, '07:00–07:59');
  assert.equal(throughput.reduce((s, x) => s + x.scans, 0), 0);

  const trends = computeMonthlyCheckInTrends([], '6m');
  assert.equal(Array.isArray(trends), true);

  const trends7d = computeMonthlyCheckInTrends(
    [
      {
        attendance_date: '2026-12-08',
        presence: 'Check-In',
        status: 'Punctual',
        check_in_at: '2026-12-07T23:50:00.000Z',
      },
    ],
    '7d'
  );
  assert.equal(trends7d.length, 1);
  assert.equal(trends7d[0].month, '08/12');

  const weekday = computeWeekdayOnTimeRates([
    {
      attendance_date: '2026-12-07',
      presence: 'Check-In',
      status: 'Punctual',
      check_in_at: '2026-12-06T23:50:00.000Z',
    },
  ]);
  assert.equal(weekday.length, 7);
});

import { getAvatarTheme } from '../src/lib/avatarThemes.ts';

test('mapTodayAttendanceRow preserves gender and getAvatarTheme separates Male and Female sets', () => {
  const mapped = mapTodayAttendanceRow({
    id: 'uuid-m1',
    student_code: 'STD2026102',
    name: 'Stephen Wong',
    homeroom: 'Grade 11 · Science',
    class_group: 'Grade 11 · Science',
    email: 'stephen.wong@school.edu',
    guardian_name: null,
    guardian_phone: null,
    portrait_seed: 2,
    gender: 'Male',
    account_status: 'Active',
    allowed_zones: ['Main Gate'],
    presence: 'Absent',
    check_in_at: null,
    status: 'Awaiting QR',
    notes: '',
    last_station: 'Main Gate QR A1',
    recap_status: 'Needs Review',
    parent_notified_at: null,
    present_days: 8,
    late_count_month: 0,
  });
  assert.equal(mapped.gender, 'Male');

  const maleTheme = getAvatarTheme(1, 'Male');
  const femaleTheme = getAvatarTheme(1, 'Female');
  assert.equal(maleTheme.gender, 'Male');
  assert.equal(femaleTheme.gender, 'Female');
  assert.notEqual(maleTheme.style, femaleTheme.style);
});
