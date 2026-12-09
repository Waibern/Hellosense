import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatAttendanceStatusLabel,
  formatGenderLabel,
  formatPresenceLabel,
  formatStaffRoleLabel,
  formatStationStatusLabel,
  formatStudentStatusLabel,
  tr,
} from '../src/lib/i18n.ts';

test('i18n helpers translate English and Indonesian dashboard labels cleanly', () => {
  assert.equal(tr('en', 'Settings', 'Pengaturan'), 'Settings');
  assert.equal(tr('id', 'Settings', 'Pengaturan'), 'Pengaturan');

  assert.equal(formatPresenceLabel('en', 'Check-In'), 'Check-In');
  assert.equal(formatPresenceLabel('id', 'Check-In'), 'Hadir');
  assert.equal(formatPresenceLabel('id', 'Absent'), 'Tidak Hadir');

  assert.equal(formatAttendanceStatusLabel('en', 'Late Check-in'), 'Late Check-in');
  assert.equal(formatAttendanceStatusLabel('id', 'Late Check-in'), 'Terlambat');
  assert.equal(formatAttendanceStatusLabel('id', 'Punctual'), 'Tepat Waktu');
  assert.equal(formatAttendanceStatusLabel('id', 'Sick Leave'), 'Sakit');

  assert.equal(formatStudentStatusLabel('id', 'Active'), 'Aktif');
  assert.equal(formatStudentStatusLabel('id', 'Suspended'), 'Ditangguhkan');

  assert.equal(formatStationStatusLabel('id', 'Degraded'), 'Terganggu');
  assert.equal(formatStaffRoleLabel('id', 'Homeroom Teacher'), 'Wali Kelas');
  assert.equal(formatGenderLabel('id', 'Female'), 'Perempuan');
  assert.equal(formatGenderLabel('id', 'Male'), 'Laki-laki');
});
