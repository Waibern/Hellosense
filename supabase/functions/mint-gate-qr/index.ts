import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { buildSignedQrPayload } from '../_shared/hmac.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Server environment is missing Supabase credentials' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized caller' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: staffRow, error: staffError } = await adminClient
    .from('staff')
    .select('id, is_active')
    .eq('auth_user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (staffError || !staffRow) {
    return jsonResponse({ error: 'Forbidden: active staff account required' }, 403);
  }

  const { data: gate, error: gateError } = await adminClient
    .from('gate')
    .select('station_code, name, qr_mode, refresh_interval_sec, status, signing_secret')
    .eq('id', 1)
    .single();

  if (gateError || !gate) {
    return jsonResponse({ error: 'Gate configuration not found' }, 404);
  }

  if (gate.status === 'Offline') {
    return jsonResponse({ error: `${gate.name} is currently offline` }, 409);
  }

  const ttlSec =
    gate.qr_mode === 'Static Poster' ? 86400 : Math.max(5, Number(gate.refresh_interval_sec) || 5);

  const payload = await buildSignedQrPayload({
    stationCode: gate.station_code,
    location: gate.name,
    refreshIntervalSec: ttlSec,
    secret: gate.signing_secret,
  });

  return jsonResponse({
    ...payload,
    qr_mode: gate.qr_mode,
    refresh_interval_sec: ttlSec,
  });
});
