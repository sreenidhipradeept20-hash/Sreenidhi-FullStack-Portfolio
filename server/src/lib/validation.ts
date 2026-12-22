import { ApiError } from './errors';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Request body must be a JSON object.');
  }
  return value as Record<string, unknown>;
}

export function requireString(value: unknown, field: string, opts: { min?: number; max?: number } = {}): string {
  const { min = 1, max = 500 } = opts;
  if (typeof value !== 'string') {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} is required.`);
  }
  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      `${field} must be at least ${min} character${min === 1 ? '' : 's'}.`,
    );
  }
  if (trimmed.length > max) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be ${max} characters or fewer.`);
  }
  return trimmed;
}

export function optionalString(
  value: unknown,
  field: string,
  opts: { min?: number; max?: number } = {},
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be text.`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const { min = 0, max = 1000 } = opts;
  if (trimmed.length < min) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be at least ${min} characters.`);
  }
  if (trimmed.length > max) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be ${max} characters or fewer.`);
  }
  return trimmed;
}

export function optionalEmail(value: unknown, field: string): string | null {
  const email = optionalString(value, field, { max: 254 });
  if (!email) return null;
  if (!EMAIL_RE.test(email)) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be a valid email address.`);
  }
  return email;
}

export function requiredEmail(value: unknown, field: string): string {
  const email = optionalString(value, field, { max: 254 });
  if (!email || !EMAIL_RE.test(email)) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be a valid email address.`);
  }
  return email.toLowerCase();
}

export function optionalUrl(value: unknown, field: string): string | null {
  const url = optionalString(value, field, { max: 600 });
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be a valid URL (starting with http:// or https://).`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must start with http:// or https://.`);
  }
  return url;
}

export function stringList(
  value: unknown,
  field: string,
  opts: { maxItems?: number; itemMax?: number } = {},
): string[] {
  const { maxItems = 30, itemMax = 120 } = opts;
  if (value === undefined || value === null) return [];
  let raw: unknown[];
  if (Array.isArray(value)) {
    raw = value;
  } else if (typeof value === 'string') {
    raw = value.split(/\r?\n/);
  } else {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be a list of text values.`);
  }
  const items: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string') {
      throw new ApiError(400, 'VALIDATION_ERROR', `${field} must contain text values only.`);
    }
    const trimmed = entry.trim();
    if (!trimmed) continue;
    if (trimmed.length > itemMax) {
      throw new ApiError(400, 'VALIDATION_ERROR', `Each entry in ${field} must be ${itemMax} characters or fewer.`);
    }
    items.push(trimmed);
    if (items.length > maxItems) {
      throw new ApiError(400, 'VALIDATION_ERROR', `${field} can contain at most ${maxItems} items.`);
    }
  }
  return items;
}

export function optionalInt(
  value: unknown,
  field: string,
  opts: { min?: number; max?: number } = {},
): number | null {
  if (value === undefined || value === null || value === '') return null;
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be a whole number.`);
  }
  if (opts.min !== undefined && num < opts.min) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be at least ${opts.min}.`);
  }
  if (opts.max !== undefined && num > opts.max) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be at most ${opts.max}.`);
  }
  return num;
}

export function optionalBoolean(value: unknown, field: string, fallback = false): boolean {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new ApiError(400, 'VALIDATION_ERROR', `${field} must be true or false.`);
}
