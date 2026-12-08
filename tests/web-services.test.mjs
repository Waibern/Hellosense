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
