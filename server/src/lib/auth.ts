import type { Request } from 'express';
import type { AdminUser } from '../types';
import { ApiError } from './errors';
import { dbQuery, isDbConfigured } from './db';
import { supabaseConfig } from './supabase';

interface SupabaseTokenResponse {
  access_token?: string;
  refresh_token?: string;
  user?: { id?: string; email?: string };
  error_description?: string;
  error_code?: string;
  msg?: string;
  error?: string;
}

interface SupabaseUserResponse {
  id?: string;
  email?: string;
}

const AUTH_NOT_CONFIGURED =
  'Admin authentication is not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY in Settings → Environment variables, then redeploy.';

function authHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: supabaseConfig.anonKey,
    'Content-Type': 'application/json',
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}

/** Signs in with Supabase Auth (email + password). */
async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ accessToken: string; user: AdminUser }> {
  if (!supabaseConfig.authConfigured) {
    throw new ApiError(503, 'DB_NOT_CONFIGURED', AUTH_NOT_CONFIGURED);
  }

  let response: Response;
  try {
    response = await fetch(`${supabaseConfig.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email, password }),
    });
  } catch (err) {
    console.error('[auth] network error', err);
    throw new ApiError(502, 'AUTH_UNAVAILABLE', 'Could not reach the authentication service. Try again shortly.');
  }

  const payload = (await response.json().catch(() => null)) as SupabaseTokenResponse | null;

  if (!response.ok || !payload?.access_token || !payload.user?.id || !payload.user?.email) {
    if (payload?.error_code === 'email_not_confirmed') {
      throw new ApiError(
        403,
        'EMAIL_NOT_CONFIRMED',
        'This email is not confirmed in Supabase Auth yet. Confirm the address (or enable Auto Confirm User) in Authentication → Users, then sign in again.',
      );
    }
    if (response.status === 400 || response.status === 401) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    const detail = payload?.error_description ?? payload?.msg ?? payload?.error ?? `status ${response.status}`;
    console.error('[auth] sign-in failed', detail);
    throw new ApiError(502, 'AUTH_UNAVAILABLE', 'The authentication service rejected the request. Try again shortly.');
  }

  return {
    accessToken: payload.access_token,
    user: { id: payload.user.id, email: payload.user.email.toLowerCase() },
  };
}

async function getUserFromToken(token: string): Promise<AdminUser | null> {
  if (!supabaseConfig.authConfigured) return null;
  try {
    const response = await fetch(`${supabaseConfig.url}/auth/v1/user`, {
      method: 'GET',
      headers: authHeaders(token),
    });
    if (!response.ok) return null;
    const user = (await response.json().catch(() => null)) as SupabaseUserResponse | null;
    if (!user?.id || !user?.email) return null;
    return { id: user.id, email: user.email.toLowerCase() };
  } catch (err) {
    console.error('[auth] token verification failed', err);
    return null;
  }
}

/**
 * Admin allow-list: emails listed in ADMIN_EMAILS or stored in the
 * public.admin_users table. If the table does not exist yet, only the env var
 * list applies.
 */
export async function isAdminEmail(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();

  const fromEnv = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  if (fromEnv.includes(normalized)) return true;

  if (!isDbConfigured()) return false;
  try {
    const result = await dbQuery<{ ok: number }>(
      'select 1 as ok from public.admin_users where lower(email) = $1 limit 1',
      [normalized],
    );
    return result.rows.length > 0;
  } catch (err) {
    const typed = err as { code?: string; message?: string };
    if (typed.code !== '42P01' && typed.code !== '3F000') {
      console.error('[auth] admin lookup failed', typed.code ?? 'unknown', typed.message ?? String(err));
    }
    return false;
  }
}

/** Signs in and requires the account to be on the admin allow-list. */
export async function signInAdmin(
  email: string,
  password: string,
): Promise<{ accessToken: string; user: AdminUser }> {
  const session = await signInWithPassword(email, password);
  const allowed = await isAdminEmail(session.user.email);
  if (!allowed) {
    // Revoke the fresh session: a non-admin account must not keep a usable token.
    await revokeToken(session.accessToken);
    throw new ApiError(
      403,
      'FORBIDDEN',
      `The account ${session.user.email} is not an administrator. Add it to ADMIN_EMAILS or the admin_users table, then try again.`,
    );
  }
  return session;
}

/** Reads the signed-in Supabase user from the Authorization header. */
export async function getBearerUser(req: Request): Promise<AdminUser | null> {
  const header = req.headers.authorization ?? '';
  if (!header.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  return getUserFromToken(token);
}

/** Requires a valid Supabase session belonging to an admin account. */
export async function authenticateAdmin(req: Request): Promise<AdminUser> {
  const header = req.headers.authorization ?? '';
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to the admin dashboard to continue.');
  }
  if (!supabaseConfig.authConfigured) {
    throw new ApiError(503, 'DB_NOT_CONFIGURED', AUTH_NOT_CONFIGURED);
  }
  const user = await getUserFromToken(token);
  if (!user) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Your session has expired. Sign in again.');
  }
  if (!(await isAdminEmail(user.email))) {
    throw new ApiError(403, 'FORBIDDEN', `The account ${user.email} is not authorised as an administrator.`);
  }
  return user;
}

export async function revokeToken(token: string): Promise<void> {
  if (!token || !supabaseConfig.authConfigured) return;
  try {
    await fetch(`${supabaseConfig.url}/auth/v1/logout`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  } catch (err) {
    console.error('[auth] logout request failed', err);
  }
}
