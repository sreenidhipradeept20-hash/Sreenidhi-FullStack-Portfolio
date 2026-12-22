import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const anonKey = (process.env.SUPABASE_ANON_KEY ?? '').trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

export const supabaseConfig = {
  url,
  anonKey,
  serviceKey,
  /** True when every value needed for database + auth access is present. */
  configured: Boolean(url && anonKey && serviceKey),
  /** Auth also needs the anon key, so it is reported separately. */
  authConfigured: Boolean(url && anonKey),
};

let serviceClient: SupabaseClient | null = null;

/**
 * Server-side Supabase client that uses the service role key. Row level
 * security is bypassed by this key, so every route that uses it performs its
 * own admin authorisation first.
 */
export function getServiceClient(): SupabaseClient | null {
  if (!supabaseConfig.configured) return null;
  if (!serviceClient) {
    serviceClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serviceClient;
}
