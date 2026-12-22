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
import { ApiError, assertDbConfigured, isSchemaMissing, translateDbError } from './errors';
import { buildBaselinePayload, SCHEMA_MISSING_NOTICE, STATIC_BASELINE_NOTICE } from './baseline';
import { dbQuery, isDbConfigured } from './db';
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

const quoteIdent = (name: string): string => `"${name.replace(/"/g, '""')}"`;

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
  if (!isDbConfigured()) {
    return buildBaselinePayload(STATIC_BASELINE_NOTICE);
  }

  try {
    const [profileRes, projectsRes, skillsRes, educationRes, certsRes] = await Promise.all([
      dbQuery('select * from public.profiles where singleton = true limit 1'),
      dbQuery('select * from public.projects order by sort_order asc, created_at asc'),
      dbQuery('select * from public.skills order by sort_order asc, name asc'),
      dbQuery('select * from public.education order by sort_order asc, created_at asc'),
      dbQuery('select * from public.certifications order by sort_order asc, created_at asc'),
    ]);

    return {
      source: 'database',
      notice: null,
      profile: profileRes.rows[0] ? mapProfile(profileRes.rows[0] as Row) : null,
      projects: (projectsRes.rows as Row[]).map(mapProject),
      skills: (skillsRes.rows as Row[]).map(mapSkill),
      education: (educationRes.rows as Row[]).map(mapEducation),
      certifications: (certsRes.rows as Row[]).map(mapCertification),
    };
  } catch (err) {
    if (isSchemaMissing(err)) {
      return buildBaselinePayload(SCHEMA_MISSING_NOTICE);
    }
    throw translateDbError(err, 'Could not load the portfolio content from the database.');
  }
}

export interface DatabaseStatus {
  configured: boolean;
  tablesReady: boolean | null;
  details: string | null;
}

export async function getDatabaseStatus(): Promise<DatabaseStatus> {
  if (!isDbConfigured()) {
    return {
      configured: false,
      tablesReady: null,
      details: 'The database connection (DATABASE_URL) is not configured yet.',
    };
  }
  try {
    await dbQuery('select 1 from public.profiles limit 1');
    return { configured: true, tablesReady: true, details: null };
  } catch (err) {
    if (isSchemaMissing(err)) {
      return {
        configured: true,
        tablesReady: false,
        details: 'The database is connected but the portfolio tables are not created yet.',
      };
    }
    const typed = err as { code?: string; message?: string };
    console.error('[health-db]', typed.code ?? 'unknown', typed.message ?? String(err));
    return {
      configured: true,
      tablesReady: null,
      details: `Database health check failed (${typed.code ?? 'unknown error'}).`,
    };
  }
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
  assertDbConfigured();
  try {
    const result = await dbQuery<{ id: string; created_at: Date | string }>(
      `insert into public.contact_messages (name, email, subject, message, status)
       values ($1, $2, $3, $4, 'new')
       returning id, created_at`,
      [input.name, input.email, input.subject, input.message],
    );
    const row = result.rows[0];
    if (!row) throw new Error('insert returned no row');
    return { id: String(row.id), createdAt: new Date(row.created_at).toISOString() };
  } catch (err) {
    throw translateDbError(err, 'Your message could not be saved right now. Please try again later.');
  }
}

export async function listMessages(): Promise<ContactMessage[]> {
  assertDbConfigured();
  try {
    const result = await dbQuery('select * from public.contact_messages order by created_at desc limit 500');
    return (result.rows as Row[]).map(mapMessage);
  } catch (err) {
    throw translateDbError(err, 'Could not load contact messages.');
  }
}

export async function updateMessageStatus(id: string, status: MessageStatus): Promise<ContactMessage> {
  assertDbConfigured();
  try {
    const result = await dbQuery(
      `update public.contact_messages
          set status = $2,
              read_at = case when $2 = 'read' then coalesce(read_at, now()) else read_at end
        where id = $1
        returning *`,
      [id, status],
    );
    const row = result.rows[0];
    if (!row) throw new ApiError(404, 'NOT_FOUND', 'That contact message no longer exists.');
    return mapMessage(row as Row);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw translateDbError(err, 'Could not update the message.');
  }
}

export async function deleteMessage(id: string): Promise<void> {
  assertDbConfigured();
  try {
    const result = await dbQuery('delete from public.contact_messages where id = $1 returning id', [id]);
    if (result.rows.length === 0) {
      throw new ApiError(404, 'NOT_FOUND', 'That contact message no longer exists.');
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw translateDbError(err, 'Could not delete the message.');
  }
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
  assertDbConfigured();
  const payload = validateProfileInput(body);

  try {
    const existing = await dbQuery<{ id: string }>('select id from public.profiles where singleton = true limit 1');
    const currentId = existing.rows[0]?.id;

    if (currentId) {
      const cols = Object.keys(payload);
      const sets = cols.map((col, index) => `${quoteIdent(col)} = $${index + 1}`).join(', ');
      const updated = await dbQuery(
        `update public.profiles set ${sets} where id = $${cols.length + 1} returning *`,
        [...cols.map((col) => payload[col]), currentId],
      );
      const row = updated.rows[0];
      if (!row) throw new ApiError(404, 'NOT_FOUND', 'The profile could not be found.');
      return mapProfile(row as Row);
    }

    const cols = Object.keys(payload);
    const placeholders = cols.map((_, index) => `$${index + 1}`).join(', ');
    const inserted = await dbQuery(
      `insert into public.profiles (${cols.map(quoteIdent).join(', ')}, singleton)
       values (${placeholders}, true)
       returning *`,
      cols.map((col) => payload[col]),
    );
    const row = inserted.rows[0];
    if (!row) throw new Error('insert returned no row');
    return mapProfile(row as Row);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw translateDbError(err, 'Could not save the profile.');
  }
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
  assertDbConfigured();
  try {
    const result = await dbQuery(
      `select * from public.${quoteIdent(key)} order by sort_order asc, created_at asc`,
    );
    return (result.rows as Row[]).map(resourceDefs[key].map);
  } catch (err) {
    throw translateDbError(err, `Could not load ${key}.`);
  }
}

export async function createResource(key: ResourceKey, body: unknown): Promise<unknown> {
  assertDbConfigured();
  const def = resourceDefs[key];
  const payload = def.validate(body);
  const cols = Object.keys(payload);
  const placeholders = cols.map((_, index) => `$${index + 1}`).join(', ');
  try {
    const result = await dbQuery(
      `insert into public.${quoteIdent(key)} (${cols.map(quoteIdent).join(', ')})
       values (${placeholders})
       returning *`,
      cols.map((col) => payload[col]),
    );
    const row = result.rows[0];
    if (!row) throw new Error('insert returned no row');
    return def.map(row as Row);
  } catch (err) {
    throw translateDbError(err, `Could not create the ${def.label}.`);
  }
}

export async function updateResource(key: ResourceKey, id: string, body: unknown): Promise<unknown> {
  assertDbConfigured();
  const def = resourceDefs[key];
  const payload = def.validate(body);
  const cols = Object.keys(payload);
  const sets = cols.map((col, index) => `${quoteIdent(col)} = $${index + 1}`).join(', ');
  try {
    const result = await dbQuery(
      `update public.${quoteIdent(key)} set ${sets} where id = $${cols.length + 1} returning *`,
      [...cols.map((col) => payload[col]), id],
    );
    const row = result.rows[0];
    if (!row) throw new ApiError(404, 'NOT_FOUND', `That ${def.label} no longer exists.`);
    return def.map(row as Row);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw translateDbError(err, `Could not update the ${def.label}.`);
  }
}

export async function deleteResource(key: ResourceKey, id: string): Promise<void> {
  assertDbConfigured();
  const def = resourceDefs[key];
  try {
    const result = await dbQuery(`delete from public.${quoteIdent(key)} where id = $1 returning id`, [id]);
    if (result.rows.length === 0) {
      throw new ApiError(404, 'NOT_FOUND', `That ${def.label} no longer exists.`);
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw translateDbError(err, `Could not delete the ${def.label}.`);
  }
}
