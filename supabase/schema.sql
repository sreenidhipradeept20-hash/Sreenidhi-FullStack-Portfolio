-- ===========================================================================
-- SREENIDHI PRADEEP T. — Portfolio database schema (Supabase / PostgreSQL)
-- Run this once in your Supabase project:  SQL Editor -> New query -> paste
-- this file -> Run. It is idempotent and safe to re-run.
-- ===========================================================================
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------------

-- Portfolio owner profile (single row enforced by the `singleton` unique key)
create table if not exists public.profiles (
  id           uuid primary key default gen_random_uuid(),
  singleton    boolean not null default true unique,
  full_name    text not null,
  headline     text,
  course       text,
  tagline      text,
  bio          text,
  email        text,
  phone        text,
  location     text,
  avatar_url   text,
  resume_url   text,
  interests    text[] not null default '{}',
  github_url   text,
  linkedin_url text,
  website_url  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Portfolio projects
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  subtitle    text,
  summary     text,
  description text,
  category    text,
  tech_stack  text[] not null default '{}',
  highlights  text[] not null default '{}',
  image_url   text,
  repo_url    text,
  live_url    text,
  featured    boolean not null default false,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Skills (level is optional: leave NULL when a proficiency score is not set)
create table if not exists public.skills (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  category   text not null default 'Core Focus',
  level      integer check (level is null or (level >= 0 and level <= 100)),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Education history
create table if not exists public.education (
  id          uuid primary key default gen_random_uuid(),
  degree      text not null,
  institution text,
  field       text,
  start_year  text,
  end_year    text,
  grade       text,
  status      text,
  description text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Certifications
create table if not exists public.certifications (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  issuer         text,
  issued_on      text,
  credential_url text,
  description    text,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Messages submitted through the public contact form
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  subject    text,
  message    text not null,
  status     text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now(),
  read_at    timestamptz
);

-- Allow-list of admin emails (business-table for dashboard access control)
create table if not exists public.admin_users (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. updated_at TRIGGERS
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['profiles', 'projects', 'skills', 'education', 'certifications']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', tbl);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      tbl
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. ACCESS CONTROL — ROW LEVEL SECURITY
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

alter table public.profiles         enable row level security;
alter table public.projects         enable row level security;
alter table public.skills           enable row level security;
alter table public.education        enable row level security;
alter table public.certifications   enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admin_users      enable row level security;

-- Public portfolio content: readable by everyone, writable only by admins.
drop policy if exists "profiles are publicly readable" on public.profiles;
create policy "profiles are publicly readable" on public.profiles
  for select using (true);

drop policy if exists "profiles are admin managed" on public.profiles;
create policy "profiles are admin managed" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "projects are publicly readable" on public.projects;
create policy "projects are publicly readable" on public.projects
  for select using (true);

drop policy if exists "projects are admin managed" on public.projects;
create policy "projects are admin managed" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "skills are publicly readable" on public.skills;
create policy "skills are publicly readable" on public.skills
  for select using (true);

drop policy if exists "skills are admin managed" on public.skills;
create policy "skills are admin managed" on public.skills
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "education is publicly readable" on public.education;
create policy "education is publicly readable" on public.education
  for select using (true);

drop policy if exists "education is admin managed" on public.education;
create policy "education is admin managed" on public.education
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "certifications are publicly readable" on public.certifications;
create policy "certifications are publicly readable" on public.certifications
  for select using (true);

drop policy if exists "certifications are admin managed" on public.certifications;
create policy "certifications are admin managed" on public.certifications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Contact messages: anyone may submit, only admins may read or change them.
drop policy if exists "anyone can submit a contact message" on public.contact_messages;
create policy "anyone can submit a contact message" on public.contact_messages
  for insert to anon, authenticated
  with check (status = 'new' and char_length(name) between 2 and 100 and char_length(message) between 10 and 3000);

drop policy if exists "contact messages are admin readable" on public.contact_messages;
create policy "contact messages are admin readable" on public.contact_messages
  for select to authenticated using (public.is_admin());

drop policy if exists "contact messages are admin updatable" on public.contact_messages;
create policy "contact messages are admin updatable" on public.contact_messages
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "contact messages are admin deletable" on public.contact_messages;
create policy "contact messages are admin deletable" on public.contact_messages
  for delete to authenticated using (public.is_admin());

-- Admin allow-list: only admins can even see it. Manage it from the SQL editor.
drop policy if exists "admin users are admin readable" on public.admin_users;
create policy "admin users are admin readable" on public.admin_users
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. SEED DATA
-- Only the facts supplied for this portfolio are seeded. Nothing about the
-- university, marks, dates or certifications is invented — add those yourself
-- in the admin dashboard once you are signed in.
-- ---------------------------------------------------------------------------
insert into public.profiles (singleton, full_name, headline, course, tagline, bio, interests)
select
  true,
  'SREENIDHI PRADEEP T.',
  '4th-year Integrated MSc Data Science student',
  'Integrated MSc Data Science',
  'Exploring data science, artificial intelligence and machine learning through hands-on projects.',
  'I am a 4th-year Integrated MSc Data Science student with a strong interest in turning data into practical, explainable solutions. My areas of focus span data science, artificial intelligence, machine learning, deep learning, computer vision, natural language processing and data analytics. I enjoy building end-to-end projects — from framing a problem and preparing data to evaluating models and presenting results clearly.',
  array[
    'Data Science',
    'Artificial Intelligence',
    'Machine Learning',
    'Deep Learning',
    'Computer Vision',
    'Natural Language Processing',
    'Data Analytics'
  ]
where not exists (select 1 from public.profiles where singleton = true);

insert into public.projects (title, subtitle, summary, description, category, tech_stack, highlights, featured, sort_order)
select * from (values
  (
    'AgriVision',
    'Climate Intelligence and Agricultural Monitoring Platform',
    'A platform concept that brings climate intelligence and agricultural monitoring together for data-driven farming decisions.',
    'AgriVision is a climate intelligence and agricultural monitoring platform that combines climate data with agricultural observations to support informed, timely decisions. The project focuses on analysing environmental signals, monitoring crop conditions and surfacing insights that are easy to act on.',
    'Climate & Agriculture',
    array['Climate Data', 'Data Analytics', 'Monitoring'],
    array['Combines climate intelligence with agricultural monitoring', 'Presents insights for data-informed decision making'],
    true,
    1
  ),
  (
    'Union Budget AI Assistant',
    'RAG-based AI application',
    'A retrieval-augmented generation (RAG) assistant for exploring Union Budget documents and answering questions in natural language.',
    'The Union Budget AI Assistant is a RAG-based application that retrieves relevant passages from budget documents and uses them to ground generated answers. It is designed to make dense fiscal documents easier to search, understand and compare.',
    'AI & Natural Language Processing',
    array['Retrieval-Augmented Generation', 'LLM Applications', 'Natural Language Processing'],
    array['Answers questions grounded in retrieved budget content', 'Makes lengthy budget documents easier to explore'],
    true,
    2
  ),
  (
    'Deep Learning Research Projects',
    'Deep Learning • Computer Vision • NLP',
    'A collection of research-oriented deep learning experiments spanning computer vision and natural language processing.',
    'A set of deep learning research projects covering model design, training, evaluation and analysis across computer vision and natural language processing tasks. Each experiment documents the problem framing, methodology and findings.',
    'Deep Learning Research',
    array['Deep Learning', 'Computer Vision', 'Natural Language Processing'],
    array['Research-oriented model experimentation', 'Covers both computer vision and NLP tasks'],
    true,
    3
  )
) as seed(title, subtitle, summary, description, category, tech_stack, highlights, featured, sort_order)
where not exists (select 1 from public.projects);

insert into public.skills (name, category, level, sort_order)
select * from (values
  ('Data Science', 'Core Focus', null::integer, 1),
  ('Artificial Intelligence', 'Core Focus', null, 2),
  ('Machine Learning', 'Core Focus', null, 3),
  ('Deep Learning', 'Core Focus', null, 4),
  ('Computer Vision', 'Core Focus', null, 5),
  ('Natural Language Processing', 'Core Focus', null, 6),
  ('Data Analytics', 'Core Focus', null, 7)
) as seed(name, category, level, sort_order)
where not exists (select 1 from public.skills);

insert into public.education (degree, field, status, description, sort_order)
select
  'Integrated MSc Data Science',
  'Data Science',
  'In progress — 4th year',
  'Currently in the fourth year of the Integrated MSc Data Science programme.',
  1
where not exists (select 1 from public.education);

-- Certifications are intentionally left empty: add your own in the admin dashboard.

-- Admin allow-list seed: the portfolio owner's email. Sign in with a Supabase
-- Auth user for this address (Authentication -> Users -> Add user), or change
-- this row from the Supabase SQL editor.
insert into public.admin_users (email)
values ('sreenidhipradeept20@gmail.com')
on conflict (email) do nothing;
