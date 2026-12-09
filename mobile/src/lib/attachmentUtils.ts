export type OptimizedImageFormat = 'webp' | 'jpeg';

export const ATTACHMENT_MAX_DIMENSION = 1440;
export const ATTACHMENT_WEBP_QUALITY = 0.78;
export const ATTACHMENT_JPEG_QUALITY = 0.8;
export const MAX_LEAVE_ATTACHMENT_BYTES = 5 * 1024 * 1024;

export function buildAttachmentFileName(
  originalName: string | null | undefined,
  format: OptimizedImageFormat,
  fallbackPrefix = 'lampiran'
): string {
  const ext = format === 'webp' ? 'webp' : 'jpg';
  const raw = (originalName ?? '').trim();
  const withoutExt = raw.replace(/\.[^./\\]+$/, '');
  const sanitizedBase = withoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = sanitizedBase || `${fallbackPrefix}-${Date.now()}`;
  return `${base}.${ext}`;
}

export function inferAttachmentMimeType(
  fileName: string,
  explicitMimeType?: string
): string {
  const normalizedExplicit = explicitMimeType?.trim().toLowerCase();
  if (normalizedExplicit) {
    if (normalizedExplicit === 'image/jpg') return 'image/jpeg';
    return normalizedExplicit;
  }

  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic') || lower.endsWith('.heif')) return 'image/heic';
  return 'image/jpeg';
}

export function formatAttachmentByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
