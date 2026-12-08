import assert from 'node:assert/strict';
import test from 'node:test';
import { extractStorageObjectPath } from '../src/services/attendanceService.ts';
import { validateStaffProfile } from '../src/services/authService.ts';

test('extractStorageObjectPath normalizes raw storage paths and signed/public bucket URLs safely', () => {
  assert.equal(
    extractStorageObjectPath('uid-123/170000-doc.pdf'),
    'uid-123/170000-doc.pdf'
  );
  assert.equal(
    extractStorageObjectPath(
      'https://erxjgbgzfbzwvyhbzfpp.supabase.co/storage/v1/object/sign/leave-attachments/uid-123/note.jpg?token=abc'
    ),
    'uid-123/note.jpg'
  );
  assert.equal(extractStorageObjectPath(''), null);
  assert.equal(extractStorageObjectPath(undefined), null);
});

test('validateStaffProfile rejects missing or inactive staff records', () => {
  const missing = validateStaffProfile(null);
  assert.equal(missing.ok, false);
  assert.match(missing.error ?? '', /authorized active staff/i);

  const inactive = validateStaffProfile({
    id: 'stf-1',
    name: 'Inactive User',
    email: 'inactive@school.edu',
    role: 'Coordinator',
    portrait_seed: 1,
    is_active: false,
  });
  assert.equal(inactive.ok, false);

  const valid = validateStaffProfile({
    id: 'stf-1',
    name: 'Ms. Sarah Jenkins',
    email: 'admin@school.edu',
    role: 'Admin',
    portrait_seed: 3,
    is_active: true,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.staff?.email, 'admin@school.edu');
});

import fs from 'node:fs';
import path from 'node:path';
import { computeRecapSummary } from '../src/lib/attendanceMetrics.ts';

test('attendanceService does not select(*) from gate (never exposes signing_secret)', () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), 'src/services/attendanceService.ts'),
    'utf8'
  );
  assert.doesNotMatch(src, /from\(['"]gate['"]\)\.select\(\s*['"]\*['"]\s*\)/);
});

test('computeRecapSummary counts real rangeRows instead of synthetic multipliers when rangeRows are provided', () => {
  const students = [
    {
      id: 's1',
      studentCode: 'STD1',
      name: 'Alice',
      homeroom: '12A',
      classGroup: '12A',
      email: 'alice@school.edu',
      portraitSeed: 1,
      accountStatus: 'Active',
      allowedZones: ['Main Gate'],
      presence: 'Check-In',
      checkInTime: '06:45 AM',
      status: 'Punctual',
      notes: '',
      lastStation: 'Main Gate QR A1',
      lastScanTime: '06:45 AM',
      presentDays: 10,
      lateCountMonth: 2,
      recapStatus: 'QR Verified',
    },
  ];
  // Selected a past window with 0 records in rangeRows -> must report 0 presentDays, not synthetic 10!
  const emptyRange = computeRecapSummary(students, [], 5, 'range', []);
  assert.equal(emptyRange.rows[0].presentDays, 0);
  assert.equal(emptyRange.rows[0].alphaDays, 5);
});
