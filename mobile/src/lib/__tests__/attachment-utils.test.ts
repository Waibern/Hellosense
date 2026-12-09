import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAttachmentFileName,
  formatAttachmentByteSize,
  inferAttachmentMimeType,
} from '../attachmentUtils.ts';

test('buildAttachmentFileName replaces HEIC/PNG/JPG extensions with .webp or .jpg and sanitizes characters', () => {
  assert.equal(buildAttachmentFileName('IMG_2048.HEIC', 'webp'), 'IMG_2048.webp');
  assert.equal(
    buildAttachmentFileName('Surat Dokter (1).png', 'webp'),
    'Surat_Dokter_1.webp'
  );
  assert.equal(buildAttachmentFileName('foto.jpeg', 'jpeg'), 'foto.jpg');
  assert.match(
    buildAttachmentFileName(undefined, 'webp', 'foto-bukti'),
    /^foto-bukti-\d+\.webp$/
  );
});

test('inferAttachmentMimeType prefers normalized explicit MIME type and infers .webp', () => {
  assert.equal(inferAttachmentMimeType('bukti.webp'), 'image/webp');
  assert.equal(inferAttachmentMimeType('bukti.heic'), 'image/heic');
  assert.equal(inferAttachmentMimeType('surat.pdf'), 'application/pdf');
  assert.equal(inferAttachmentMimeType('lampiran.jpg', 'image/jpg'), 'image/jpeg');
  assert.equal(inferAttachmentMimeType('lampiran.bin', 'image/webp'), 'image/webp');
});

test('formatAttachmentByteSize formats B, KB, and MB cleanly', () => {
  assert.equal(formatAttachmentByteSize(512), '512 B');
  assert.equal(formatAttachmentByteSize(145_000), '142 KB');
  assert.equal(formatAttachmentByteSize(2.4 * 1024 * 1024), '2.4 MB');
});
