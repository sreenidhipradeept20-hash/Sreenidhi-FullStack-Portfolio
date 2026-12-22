import type {
  AdminUser,
  Certification,
  ContactMessage,
  ContactPayload,
  ContactResult,
  EducationItem,
  HealthStatus,
  MessageStatus,
  PortfolioPayload,
  Profile,
  Project,
  ResourceKey,
  Skill,
} from './types';

export const TOKEN_STORAGE_KEY = 'sp-portfolio-admin-token';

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

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong. Please try again.';
}

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errObj = (data as { error?: { code?: string; message?: string } } | null)?.error;
    if (response.status === 401 && token && path !== '/auth/login') {
      onUnauthorized?.();
    }
    throw new ApiError(
      response.status,
      errObj?.code ?? 'REQUEST_FAILED',
      errObj?.message ?? `Request failed with status ${response.status}.`,
    );
  }

  return data as T;
}

export const api = {
  fetchPortfolio: () => apiRequest<PortfolioPayload>('/portfolio'),
  fetchHealth: () => apiRequest<HealthStatus>('/health'),
  sendContactMessage: (payload: ContactPayload) =>
    apiRequest<ContactResult>('/contact', { method: 'POST', body: payload }),

  login: (email: string, password: string) =>
    apiRequest<{ accessToken: string; user: AdminUser }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  me: (token: string) => apiRequest<{ user: AdminUser }>('/auth/me', { token }),
  logout: (token: string) => apiRequest<void>('/auth/logout', { method: 'POST', token }),

  updateProfile: (token: string, payload: Record<string, unknown>) =>
    apiRequest<{ profile: Profile }>('/admin/profile', { method: 'PUT', token, body: payload }),

  listMessages: (token: string) => apiRequest<{ items: ContactMessage[] }>('/admin/messages', { token }),
  updateMessageStatus: (token: string, id: string, status: MessageStatus) =>
    apiRequest<{ item: ContactMessage }>(`/admin/messages/${id}`, {
      method: 'PATCH',
      token,
      body: { status },
    }),
  deleteMessage: (token: string, id: string) =>
    apiRequest<{ deleted: boolean; id: string }>(`/admin/messages/${id}`, { method: 'DELETE', token }),

  listResource: <T>(token: string, resource: ResourceKey) =>
    apiRequest<{ items: T[] }>(`/admin/${resource}`, { token }),
  createResource: <T>(token: string, resource: ResourceKey, payload: Record<string, unknown>) =>
    apiRequest<{ item: T }>(`/admin/${resource}`, { method: 'POST', token, body: payload }),
  updateResource: <T>(token: string, resource: ResourceKey, id: string, payload: Record<string, unknown>) =>
    apiRequest<{ item: T }>(`/admin/${resource}/${id}`, { method: 'PUT', token, body: payload }),
  deleteResource: (token: string, resource: ResourceKey, id: string) =>
    apiRequest<{ deleted: boolean; id: string }>(`/admin/${resource}/${id}`, { method: 'DELETE', token }),
};

export type AdminResourceItem = Project | Skill | EducationItem | Certification;
