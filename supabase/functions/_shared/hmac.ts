const NONCE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateNonce(prefix = 'HS'): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += NONCE_CHARS[bytes[i] % NONCE_CHARS.length];
  }
  return `${prefix}-${suffix}`;
}

export async function signGateToken(
  secret: string,
  stationCode: string,
  nonce: string,
  expiresAtIso: string
): Promise<string> {
  const unixExp = Math.floor(Date.parse(expiresAtIso) / 1000);
  const message = `${stationCode}|${nonce}|${unixExp}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface SignedQrPayload {
  app: 'hellosense';
  station_id: 'st-a1';
  station_code: string;
  location: string;
  token: string;
  expires_at: string;
  sig: string;
}

export async function buildSignedQrPayload(params: {
  stationCode: string;
  location: string;
  refreshIntervalSec: number;
  secret: string;
  nowMs?: number;
}): Promise<SignedQrPayload> {
  const baseMs = params.nowMs ?? Date.now();
  const alignedExpMs = Math.floor((baseMs + params.refreshIntervalSec * 1000) / 1000) * 1000;
  const expiresAtIso = new Date(alignedExpMs).toISOString();
  const token = generateNonce('HS');
  const sig = await signGateToken(params.secret, params.stationCode, token, expiresAtIso);

  return {
    app: 'hellosense',
    station_id: 'st-a1',
    station_code: params.stationCode,
    location: params.location,
    token,
    expires_at: expiresAtIso,
    sig,
  };
}
