const url = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const anonKey = (process.env.SUPABASE_ANON_KEY ?? '').trim();

/**
 * Supabase Auth (GoTrue) REST settings. Database access uses the pooled
 * PostgreSQL connection in ./db.ts, so no service-role key is required.
 */
export const supabaseConfig = {
  url,
  anonKey,
  /** True when the values needed to call Supabase Auth are present. */
  authConfigured: Boolean(url && anonKey),
};
