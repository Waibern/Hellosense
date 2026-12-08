import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMinutesToClock(totalMinutes: number): { time: string; period: 'AM' | 'PM' } {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    time: `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')}`,
    period,
  };
}

export function getCurrentClockLabel(): string {
  const now = new Date();
  const h24 = now.getHours();
  const mins = now.getMinutes();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

export function generateRandomQrToken(prefix = 'HS-QR'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 6; i += 1) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${part}`;
}

export function buildStationQrPayload(
  stationId: string,
  nonce: string,
  expiresAtIso: string,
  location = 'Main Gate QR A1',
  stationCode = 'MAIN-A1'
): string {
  return JSON.stringify({
    app: 'hellosense',
    station_id: stationId,
    station_code: stationCode,
    location,
    token: nonce,
    expires_at: expiresAtIso,
  });
}
