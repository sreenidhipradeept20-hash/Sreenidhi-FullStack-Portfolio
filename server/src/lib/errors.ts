import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { getServiceClient } from './supabase';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const DB_NOT_CONFIGURED_MESSAGE =
  'Supabase is not configured on the server. Add SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in Settings → Environment variables, then redeploy.';

export const SCHEMA_NOT_READY_MESSAGE =
  'The portfolio tables are not created yet. Run supabase/schema.sql in the Supabase SQL editor, then reload this page.';

export function requireServiceClient() {
  const client = getServiceClient();
  if (!client) {
    throw new ApiError(503, 'DB_NOT_CONFIGURED', DB_NOT_CONFIGURED_MESSAGE);
  }
  return client;
}

export function isSchemaMissing(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  return code === '42P01' || code === 'PGRST205' || code === '3F000';
}

interface DbErrorShape {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

/** Maps a Supabase/Postgres error to a safe API error without leaking internals. */
export function translateDbError(error: unknown, fallbackMessage: string): ApiError {
  const err = (error ?? {}) as DbErrorShape;
  console.error('[db-error]', err.code ?? 'unknown', err.message ?? String(error));
  if (isSchemaMissing(error)) {
    return new ApiError(503, 'SCHEMA_MISSING', SCHEMA_NOT_READY_MESSAGE);
  }
  if (err.code === '23505') {
    return new ApiError(409, 'DUPLICATE', 'A record with these details already exists.');
  }
  if (err.code === '23503') {
    return new ApiError(409, 'CONFLICT', 'That change conflicts with a related record.');
  }
  if (err.code === '22P02' || err.code === '23514') {
    return new ApiError(400, 'INVALID_INPUT', 'One of the submitted values is not valid.');
  }
  if (err.code === 'PGRST116') {
    return new ApiError(404, 'NOT_FOUND', 'The requested record no longer exists.');
  }
  return new ApiError(500, 'DB_ERROR', fallbackMessage);
}

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => unknown;

export function asyncHandler(handler: AsyncHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
