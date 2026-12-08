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
  assert.equal(policy.qrMode, 'Dynamic 5s');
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

test('mapLeaveRowsToRequests & buildStudentNotifications reflect approved leaves and alpha', () => {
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

test('mapStudentRowToProfile preserves gender and portraitSeed for Mobile Avatar', () => {
  const female = mapStudentRowToProfile({
    id: 'std-f',
    student_code: 'STD2026101',
    name: 'Maria Moore',
    email: 'maria.moore@school.edu',
    class_group: 'Grade 12 · Science',
    homeroom: 'Grade 12 · Science',
    account_status: 'Active',
    gender: 'Female',
    portrait_seed: 3,
  });
  assert.equal(female.gender, 'Female');
  assert.equal(female.portraitSeed, 3);
});
