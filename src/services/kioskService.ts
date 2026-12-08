import { requireSupabase } from '../lib/supabase.ts';

export interface SignedGateQrPayload {
  app: 'hellosense';
  station_id: 'st-a1';
  station_code: string;
  location: string;
  token: string;
  expires_at: string;
  sig: string;
  qr_mode?: string;
  refresh_interval_sec?: number;
}

export async function mintGateQrPayload(): Promise<SignedGateQrPayload> {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke<SignedGateQrPayload>('mint-gate-qr', {
    body: {},
  });

  if (error) {
    throw new Error(error.message || 'Unable to mint gate QR payload');
  }
  if (!data || !data.token || !data.sig) {
    throw new Error('Gate QR response was incomplete');
  }
  return data;
}
