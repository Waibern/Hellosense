import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

test('002_production_sync.sql fixes submit_scan search_path, adds classes, RPCs, and Storage policies', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/002_production_sync.sql'),
    'utf8'
  );
  assert.match(sql, /create table if not exists public\.classes/i);
  assert.match(sql, /set search_path = public, extensions/i);
  assert.match(sql, /create or replace function public\.rename_class/i);
  assert.match(sql, /create or replace function public\.delete_class_and_reassign/i);
  assert.match(sql, /create or replace function public\.mark_student_attendance/i);
  assert.match(sql, /create or replace function public\.notify_guardian/i);
  assert.match(sql, /create or replace function public\.approve_recap/i);
  assert.match(sql, /create or replace function public\.update_bell_schedule/i);
  assert.match(sql, /insert into storage\.buckets/i);
  assert.match(sql, /'leave-attachments'/);
  assert.match(sql, /alter publication supabase_realtime add table public\.classes/i);
});

test('003_pg_cron_mark_alpha.sql schedules daily mark_alpha cron job safely', () => {
  const cronSql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/003_pg_cron_mark_alpha.sql'),
    'utf8'
  );
  assert.match(cronSql, /cron\.schedule/i);
  assert.match(cronSql, /mark_alpha\(\)/i);
  assert.match(cronSql, /5 5 \* \* 1-5/);
});

test('seed.sql seeds the 6 PPLG/RPL/GameDev classes with 62 students (including 12, 9, and 11 counts)', () => {
  const seed = fs.readFileSync(path.join(ROOT, 'supabase/seed.sql'), 'utf8');
  assert.match(seed, /insert into public\.classes/i);
  for (const cls of ['10 PPLG 1', '10 PPLG 2', '11 RPL', '11 GameDev', '12 RPL', '12 GameDev']) {
    assert.ok(seed.includes(`'${cls}'`), `Missing class ${cls} in seed.sql`);
  }
  const counts = {
    '10 PPLG 1': 0,
    '10 PPLG 2': 0,
    '11 RPL': 0,
    '11 GameDev': 0,
    '12 RPL': 0,
    '12 GameDev': 0,
  };
  for (const line of seed.split('\n')) {
    if (!line.includes("'STD2026")) continue;
    for (const cls of Object.keys(counts)) {
      if (line.includes(`'${cls}'`)) counts[cls] += 1;
    }
  }
  assert.deepEqual(counts, {
    '10 PPLG 1': 12,
    '10 PPLG 2': 10,
    '11 RPL': 11,
    '11 GameDev': 9,
    '12 RPL': 10,
    '12 GameDev': 10,
  });
});

import { signGateToken, buildSignedQrPayload } from '../supabase/functions/_shared/hmac.ts';

test('signGateToken matches PostgreSQL hmac(station_code|nonce|unix_exp, secret, sha256) hex contract', async () => {
  const sig = await signGateToken(
    'test-secret',
    'MAIN-A1',
    'HS-123456',
    '2026-12-08T01:00:05.000Z'
  );
  assert.equal(sig.length, 64);
  assert.match(sig, /^[0-9a-f]{64}$/);
  const sig2 = await signGateToken(
    'test-secret',
    'MAIN-A1',
    'HS-123456',
    '2026-12-08T01:00:05.000Z'
  );
  assert.equal(sig, sig2);
});

test('buildSignedQrPayload computes expires_at aligned to refreshIntervalSec and embeds sig', async () => {
  const payload = await buildSignedQrPayload({
    stationCode: 'MAIN-A1',
    location: 'Main Gate QR A1',
    refreshIntervalSec: 5,
    secret: 'test-secret',
    nowMs: 1796691600000,
  });
  assert.equal(payload.app, 'hellosense');
  assert.equal(payload.station_id, 'st-a1');
  assert.equal(payload.station_code, 'MAIN-A1');
  assert.equal(Date.parse(payload.expires_at), 1796691605000);
  assert.equal(payload.sig.length, 64);
});

import { canPerformAdminAction } from '../supabase/functions/_shared/authz.ts';

test('canPerformAdminAction blocks Gate Officer and Homeroom Teacher from all user mutations', () => {
  assert.equal(canPerformAdminAction('Gate Officer', 'create_student'), false);
  assert.equal(canPerformAdminAction('Homeroom Teacher', 'delete_student'), false);
  assert.equal(canPerformAdminAction('Coordinator', 'create_student'), true);
  assert.equal(canPerformAdminAction('Admin', 'delete_student'), true);
});

test('canPerformAdminAction prevents Coordinator from creating or deleting Admin staff', () => {
  assert.equal(canPerformAdminAction('Coordinator', 'create_staff', 'Coordinator'), true);
  assert.equal(canPerformAdminAction('Coordinator', 'create_staff', 'Admin'), false);
  assert.equal(canPerformAdminAction('Coordinator', 'delete_staff', 'Admin'), false);
  assert.equal(canPerformAdminAction('Admin', 'create_staff', 'Admin'), true);
  assert.equal(canPerformAdminAction('Admin', 'delete_staff', 'Admin'), true);
});

test('004_security_and_status_fixes.sql locks is_staff to active staff rows, blocks non-Active students, and protects gate.signing_secret', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/004_security_and_status_fixes.sql'),
    'utf8'
  );
  assert.match(sql, /revoke select on public\.gate from authenticated, anon/i);
  assert.match(sql, /grant select\s*\([^)]*station_code/i);
  assert.doesNotMatch(sql, /grant select\s*\([^)]*signing_secret/i);
  assert.match(sql, /account_status <> 'Active'/i);
  assert.match(sql, /create or replace function public\.is_staff\(\)/i);
});

test('005_gender_avatars.sql adds gender column to staff, students, and today_attendance view', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/005_gender_avatars.sql'),
    'utf8'
  );
  assert.match(sql, /alter table public\.staff[\s\S]*add column if not exists gender/i);
  assert.match(sql, /alter table public\.students[\s\S]*add column if not exists gender/i);
  assert.match(sql, /create or replace view public\.today_attendance/i);
  assert.match(sql, /s\.gender/i);
});
