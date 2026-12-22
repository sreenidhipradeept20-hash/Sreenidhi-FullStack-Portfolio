import type {
  Certification,
  ContactMessage,
  EducationItem,
  MessageStatus,
  PortfolioPayload,
  Profile,
  Project,
  Skill,
} from '../types';
import {
  ApiError,
  isSchemaMissing,
  requireServiceClient,
  translateDbError,
} from './errors';
import { buildBaselinePayload, SCHEMA_MISSING_NOTICE, STATIC_BASELINE_NOTICE } from './baseline';
import { getServiceClient, supabaseConfig } from './supabase';
import {
  asRecord,
  optionalBoolean,
  optionalEmail,
  optionalInt,
  optionalString,
  optionalUrl,
  requireString,
  stringList,
} from './validation';

type Row = Record<string, any>;

const toTextArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0) : [];
const toText = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;
const toNumber = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const toLevel = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

export const mapProfile = (row: Row): Profile => ({
  id: String(row.id),
  fullName: String(row.full_name ?? ''),
  headline: toText(row.headline),
  course: toText(row.course),
  tagline: toText(row.tagline),
  bio: toText(row.bio),
  email: toText(row.email),
  phone: toText(row.phone),
  location: toText(row.location),
  avatarUrl: toText(row.avatar_url),
  resumeUrl: toText(row.resume_url),
  interests: toTextArray(row.interests),
  githubUrl: toText(row.github_url),
  linkedinUrl: toText(row.linkedin_url),
  websiteUrl: toText(row.website_url),
  updatedAt: toText(row.updated_at),
});

export const mapProject = (row: Row): Project => ({
  id: String(row.id),
  title: String(row.title ?? ''),
  subtitle: toText(row.subtitle),
  summary: toText(row.summary),
  description: toText(row.description),
  category: toText(row.category),
  techStack: toTextArray(row.tech_stack),
  highlights: toTextArray(row.highlights),
  imageUrl: toText(row.image_url),
  repoUrl: toText(row.repo_url),
  liveUrl: toText(row.live_url),
  featured: Boolean(row.featured),
  sortOrder: toNumber(row.sort_order),
  updatedAt: toText(row.updated_at),
});

export const mapSkill = (row: Row): Skill => ({
  id: String(row.id),
  name: String(row.name ?? ''),
  category: String(row.category ?? 'Core Focus'),
  level: toLevel(row.level),
  sortOrder: toNumber(row.sort_order),
  updatedAt: toText(row.updated_at),
});

export const mapEducation = (row: Row): EducationItem => ({
  id: String(row.id),
  degree: String(row.degree ?? ''),
  institution: toText(row.institution),
  field: toText(row.field),
  startYear: toText(row.start_year),
  endYear: toText(row.end_year),
  grade: toText(row.grade),
  status: toText(row.status),
  description: toText(row.description),
  sortOrder: toNumber(row.sort_order),
  updatedAt: toText(row.updated_at),
});

export const mapCertification = (row: Row): Certification => ({
  id: String(row.id),
  title: String(row.title ?? ''),
  issuer: toText(row.issuer),
  issuedOn: toText(row.issued_on),
  credentialUrl: toText(row.credential_url),
  description: toText(row.description),
  sortOrder: toNumber(row.sort_order),
  updatedAt: toText(row.updated_at),
});

export const mapMessage = (row: Row): ContactMessage => ({
  id: String(row.id),
  name: String(row.name ?? ''),
  email: String(row.email ?? ''),
  subject: toText(row.subject),
  message: String(row.message ?? ''),
  status: (row.status === 'read' || row.status === 'archived' ? row.status : 'new') as MessageStatus,
  createdAt: String(row.created_at ?? ''),
  readAt: toText(row.read_at),
});

// ---------------------------------------------------------------------------
// Public reads
// ---------------------------------------------------------------------------

export async function loadPortfolio(): Promise<PortfolioPayload> {
  if (!supabaseConfig.configured) {
    return buildBaselinePayload(STATIC_BASELINE_NOTICE);
  }
  const client = getServiceClient();
  if (!client) {
    return buildBaselinePayload(STATIC_BASELINE_NOTICE);
  }

  const [profileRes, projectsRes, skillsRes, educationRes, certsRes] = await Promise.all([
    client.from('profiles').select('*').eq('singleton', true).maybeSingle(),
    client.from('projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    client.from('skills').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
    client.from('education').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    client
      .from('certifications')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  const firstError = [profileRes.error, projectsRes.error, skillsRes.error, educationRes.error, certsRes.error].find(
    (e) => Boolean(e),
  );

  if (firstError) {
    if (isSchemaMissing(firstError)) {
      return buildBaselinePayload(SCHEMA_MISSING_NOTICE);
    }
    throw translateDbError(firstError, 'Could not load the portfolio content from the database.');
  }

  return {
    source: 'database',
    notice: null,
    profile: profileRes.data ? mapProfile(profileRes.data as Row) : null,
    projects: ((projectsRes.data ?? []) as Row[]).map(mapProject),
    skills: ((skillsRes.data ?? []) as Row[]).map(mapSkill),
    education: ((educationRes.data ?? []) as Row[]).map(mapEducation),
    certifications: ((certsRes.data ?? []) as Row[]).map(mapCertification),
  };
}

export interface DatabaseStatus {
  configured: boolean;
  tablesReady: boolean | null;
  details: string | null;
}

export async function getDatabaseStatus(): Promise<DatabaseStatus> {
  if (!supabaseConfig.configured) {
    return {
      configured: false,
      tablesReady: null,
      details: 'Supabase credentials are not configured yet.',
    };
  }
  const client = getServiceClient();
  if (!client) {
    return { configured: false, tablesReady: null, details: 'Supabase client unavailable.' };
  }
  const { error } = await client.from('profiles').select('id').limit(1);
  if (!error) return { configured: true, tablesReady: true, details: null };
  if (isSchemaMissing(error)) {
    return {
      configured: true,
      tablesReady: false,
      details: 'Supabase is connected but the portfolio tables are missing. Run supabase/schema.sql.',
    };
  }
  console.error('[health-db]', error.code ?? 'unknown', error.message);
  return {
    configured: true,
    tablesReady: null,
    details: `Database health check failed (${error.code ?? 'unknown error'}).`,
  };
}

// ---------------------------------------------------------------------------
// Contact messages
// ---------------------------------------------------------------------------

export interface ContactInput {
  name: string;
  email: string;
  subject: string | null;
  message: string;
}

export async function createContactMessage(input: ContactInput): Promise<{ id: string; createdAt: string }> {
  const client = requireServiceClient();
  const { data, error } = await client
    .from('contact_messages')
    .insert({
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      status: 'new',
    })
    .select('id, created_at')
    .single();
  if (error) throw translateDbError(error, 'Your message could not be saved right now. Please try again later.');
  const row = data as Row;
  return { id: String(row.id), createdAt: String(row.created_at) };
}

export async function listMessages(): Promise<ContactMessage[]> {
  const client = requireServiceClient();
  const { data, error } = await client
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw translateDbError(error, 'Could not load contact messages.');
  return ((data ?? []) as Row[]).map(mapMessage);
}

export async function updateMessageStatus(id: string, status: MessageStatus): Promise<ContactMessage> {
  const client = requireServiceClient();
  const current = await client.from('contact_messages').select('*').eq('id', id).maybeSingle();
  if (current.error) throw translateDbError(current.error, 'Could not update the message.');
  if (!current.data) throw new ApiError(404, 'NOT_FOUND', 'That contact message no longer exists.');

  const existing = current.data as Row;
  const patch: Record<string, unknown> = { status };
  if (status === 'read' && !existing.read_at) patch.read_at = new Date().toISOString();

  const updated = await client
    .from('contact_messages')
    .update(patch)
    .eq('id', id)
    .select('*')
    .maybeSingle();
  if (updated.error) throw translateDbError(updated.error, 'Could not update the message.');
  if (!updated.data) throw new ApiError(404, 'NOT_FOUND', 'That contact message no longer exists.');
  return mapMessage(updated.data as Row);
}

export async function deleteMessage(id: string): Promise<void> {
  const client = requireServiceClient();
  const { data, error } = await client.from('contact_messages').delete().eq('id', id).select('id').maybeSingle();
  if (error) throw translateDbError(error, 'Could not delete the message.');
  if (!data) throw new ApiError(404, 'NOT_FOUND', 'That contact message no longer exists.');
}

// ---------------------------------------------------------------------------
// Profile update
// ---------------------------------------------------------------------------

function validateProfileInput(body: unknown): Record<string, unknown> {
  const data = asRecord(body);
  return {
    full_name: requireString(data.fullName, 'Full name', { min: 2, max: 120 }),
    headline: optionalString(data.headline, 'Headline', { max: 160 }),
    course: optionalString(data.course, 'Course', { max: 160 }),
    tagline: optionalString(data.tagline, 'Tagline', { max: 300 }),
    bio: optionalString(data.bio, 'Bio', { max: 4000 }),
    email: optionalEmail(data.email, 'Email'),
    phone: optionalString(data.phone, 'Phone', { max: 40 }),
    location: optionalString(data.location, 'Location', { max: 120 }),
    avatar_url: optionalUrl(data.avatarUrl, 'Profile photo URL'),
    resume_url: optionalUrl(data.resumeUrl, 'Resume URL'),
    interests: stringList(data.interests, 'Interests', { maxItems: 20, itemMax: 60 }),
    github_url: optionalUrl(data.githubUrl, 'GitHub URL'),
    linkedin_url: optionalUrl(data.linkedinUrl, 'LinkedIn URL'),
    website_url: optionalUrl(data.websiteUrl, 'Website URL'),
  };
}

export async function updateProfile(body: unknown): Promise<Profile> {
  const client = requireServiceClient();
  const payload = validateProfileInput(body);

  const current = await client.from('profiles').select('*').eq('singleton', true).maybeSingle();
  if (current.error) throw translateDbError(current.error, 'Could not load the profile before saving.');

  if (current.data) {
    const updated = await client
      .from('profiles')
      .update(payload)
      .eq('id', (current.data as Row).id)
      .select('*')
      .single();
    if (updated.error) throw translateDbError(updated.error, 'Could not save the profile.');
    return mapProfile(updated.data as Row);
  }

  const inserted = await client
    .from('profiles')
    .insert({ ...payload, singleton: true })
    .select('*')
    .single();
  if (inserted.error) throw translateDbError(inserted.error, 'Could not create the profile.');
  return mapProfile(inserted.data as Row);
}

// ---------------------------------------------------------------------------
// Generic CRUD for projects, skills, education and certifications
// ---------------------------------------------------------------------------

export type ResourceKey = 'projects' | 'skills' | 'education' | 'certifications';

interface ResourceDef {
  map: (row: Row) => unknown;
  validate: (body: unknown) => Record<string, unknown>;
  label: string;
}

function validateProjectInput(body: unknown): Record<string, unknown> {
  const data = asRecord(body);
  return {
    title: requireString(data.title, 'Project title', { min: 2, max: 140 }),
    subtitle: optionalString(data.subtitle, 'Subtitle', { max: 220 }),
    summary: optionalString(data.summary, 'Summary', { max: 400 }),
    description: optionalString(data.description, 'Description', { max: 4000 }),
    category: optionalString(data.category, 'Category', { max: 80 }),
    tech_stack: stringList(data.techStack, 'Tech stack', { maxItems: 20, itemMax: 60 }),
    highlights: stringList(data.highlights, 'Highlights', { maxItems: 12, itemMax: 400 }),
    image_url: optionalUrl(data.imageUrl, 'Image URL'),
    repo_url: optionalUrl(data.repoUrl, 'Repository URL'),
    live_url: optionalUrl(data.liveUrl, 'Live demo URL'),
    featured: optionalBoolean(data.featured, 'Featured', false),
    sort_order: optionalInt(data.sortOrder, 'Sort order', { min: -1000, max: 1000 }) ?? 0,
  };
}

function validateSkillInput(body: unknown): Record<string, unknown> {
  const data = asRecord(body);
  return {
    name: requireString(data.name, 'Skill name', { min: 1, max: 80 }),
    category: optionalString(data.category, 'Category', { max: 60 }) ?? 'Core Focus',
    level: optionalInt(data.level, 'Proficiency level', { min: 0, max: 100 }),
    sort_order: optionalInt(data.sortOrder, 'Sort order', { min: -1000, max: 1000 }) ?? 0,
  };
}

function validateEducationInput(body: unknown): Record<string, unknown> {
  const data = asRecord(body);
  return {
    degree: requireString(data.degree, 'Degree / programme', { min: 2, max: 160 }),
    institution: optionalString(data.institution, 'Institution', { max: 200 }),
    field: optionalString(data.field, 'Field of study', { max: 120 }),
    start_year: optionalString(data.startYear, 'Start year', { max: 40 }),
    end_year: optionalString(data.endYear, 'End year', { max: 40 }),
    grade: optionalString(data.grade, 'Grade / marks', { max: 80 }),
    status: optionalString(data.status, 'Status', { max: 80 }),
    description: optionalString(data.description, 'Description', { max: 2500 }),
    sort_order: optionalInt(data.sortOrder, 'Sort order', { min: -1000, max: 1000 }) ?? 0,
  };
}

function validateCertificationInput(body: unknown): Record<string, unknown> {
  const data = asRecord(body);
  return {
    title: requireString(data.title, 'Certification title', { min: 2, max: 160 }),
    issuer: optionalString(data.issuer, 'Issuing organisation', { max: 160 }),
    issued_on: optionalString(data.issuedOn, 'Date issued', { max: 60 }),
    credential_url: optionalUrl(data.credentialUrl, 'Credential URL'),
    description: optionalString(data.description, 'Description', { max: 1500 }),
    sort_order: optionalInt(data.sortOrder, 'Sort order', { min: -1000, max: 1000 }) ?? 0,
  };
}

const resourceDefs: Record<ResourceKey, ResourceDef> = {
  projects: { map: mapProject, validate: validateProjectInput, label: 'project' },
  skills: { map: mapSkill, validate: validateSkillInput, label: 'skill' },
  education: { map: mapEducation, validate: validateEducationInput, label: 'education entry' },
  certifications: { map: mapCertification, validate: validateCertificationInput, label: 'certification' },
};

export function isResourceKey(value: string): value is ResourceKey {
  return Object.prototype.hasOwnProperty.call(resourceDefs, value);
}

export async function listResource(key: ResourceKey): Promise<unknown[]> {
  const client = requireServiceClient();
  const { data, error } = await client
    .from(key)
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw translateDbError(error, `Could not load ${key}.`);
  return ((data ?? []) as Row[]).map(resourceDefs[key].map);
}

export async function createResource(key: ResourceKey, body: unknown): Promise<unknown> {
  const client = requireServiceClient();
  const def = resourceDefs[key];
  const payload = def.validate(body);
  const { data, error } = await client.from(key).insert(payload).select('*').single();
  if (error) throw translateDbError(error, `Could not create the ${def.label}.`);
  return def.map(data as Row);
}

export async function updateResource(key: ResourceKey, id: string, body: unknown): Promise<unknown> {
  const client = requireServiceClient();
  const def = resourceDefs[key];
  const payload = def.validate(body);
  const { data, error } = await client.from(key).update(payload).eq('id', id).select('*').maybeSingle();
  if (error) throw translateDbError(error, `Could not update the ${def.label}.`);
  if (!data) throw new ApiError(404, 'NOT_FOUND', `That ${def.label} no longer exists.`);
  return def.map(data as Row);
}

export async function deleteResource(key: ResourceKey, id: string): Promise<void> {
  const client = requireServiceClient();
  const def = resourceDefs[key];
  const { data, error } = await client.from(key).delete().eq('id', id).select('id').maybeSingle();
  if (error) throw translateDbError(error, `Could not delete the ${def.label}.`);
  if (!data) throw new ApiError(404, 'NOT_FOUND', `That ${def.label} no longer exists.`);
}
