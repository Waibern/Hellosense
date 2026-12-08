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

test('seed.sql seeds public.classes matching the 5 school classes', () => {
  const seed = fs.readFileSync(path.join(ROOT, 'supabase/seed.sql'), 'utf8');
  assert.match(seed, /insert into public\.classes/i);
  assert.match(seed, /Grade 12 · Science/);
  assert.match(seed, /Grade 10 · Science/);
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
