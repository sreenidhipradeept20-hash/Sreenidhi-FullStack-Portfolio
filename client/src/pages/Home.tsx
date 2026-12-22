import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Cpu,
  Eye,
  GraduationCap,
  Layers,
  LineChart,
  Mail,
  MessageSquareText,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { InitialsAvatar } from '../components/InitialsAvatar';
import { ProjectCard } from '../components/ProjectCard';
import { ErrorState, LoadingState, SectionHeading, StatusBanner } from '../components/States';
import { SocialLinks } from '../components/SocialLinks';
import { usePortfolio } from '../context/PortfolioContext';
import { FOCUS_AREA_ICONS, FOCUS_AREA_FALLBACKS, mapFocusIcon } from '../lib/focus';

// SectionHeading is re-exported from FormField.tsx; keep imports explicit.
import { SectionHeading as Heading } from '../components/FormField';
void SectionHeading;
void Heading;

export default function Home() {
  const { data, loading, error, reload } = usePortfolio();

  if (loading && !data) {
    return (
      <section className="section-shell">
        <LoadingState label="Loading portfolio…" className="min-h-[60vh]" />
      </section>
    );
  }

  if (!data) {
    return (
      <section className="section-shell py-10">
        <ErrorState
          title="Could not load the portfolio"
          message={error ?? 'The portfolio API did not return any data.'}
          onRetry={() => void reload()}
        />
      </section>
    );
  }

  const profile = data.profile;
  const name = profile?.fullName || 'Sreenidhi Pradeep T.';
  const course = profile?.course || 'Integrated MSc Data Science';
  const interests = profile && profile.interests.length > 0 ? profile.interests : FOCUS_AREA_FALLBACKS;
  const skillCategories = new Set(data.skills.map((skill) => skill.category)).size;

  const featured = [...data.projects]
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder)
    .slice(0, 3);

  const stats = [
    { label: 'Projects', value: data.projects.length, icon: Layers },
    { label: 'Skill areas', value: skillCategories, icon: Cpu },
    { label: 'Focus areas', value: interests.length, icon: Sparkles },
  ];

  return (
    <>
      {/* ---------------- Two-column hero ---------------- */}
      <section className="relative overflow-hidden">
        <div className="grid-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" aria-hidden="true" />

        <div className="section-shell relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="animate-fade-up text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Academic Portfolio
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl">
              SREENIDHI
              <br />
              <span className="text-gradient">PRADEEP T.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base font-medium text-cyan-100/90 sm:text-lg lg:mx-0">
              {profile?.headline || '4th-year Integrated MSc Data Science student'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <span className="chip">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                {course}
              </span>
              <span className="chip-neutral">4th Year</span>
            </div>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base lg:mx-0">
              {profile?.tagline ||
                'Exploring the intersection of data science, machine learning and artificial intelligence to build intelligent, data-driven systems.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <Link to="/projects" className="btn-primary">
                View Projects
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/contact" className="btn-secondary">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Contact Me
              </Link>
              {profile?.resumeUrl && (
                <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                  Resume
                </a>
              )}
            </div>

            {profile && <SocialLinks profile={profile} className="mt-6 flex flex-wrap justify-center gap-2 lg:justify-start" />}

            <dl className="mt-9 grid grid-cols-3 gap-3 sm:max-w-md sm:mx-auto lg:mx-0">
              {stats.map(({ label, value, icon: Icon }) => (
                <div key={label} className="glass-card px-3 py-3.5 text-left">
                  <Icon className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <dd className="mt-2 font-display text-2xl font-bold text-white">{value}</dd>
                  <dt className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Profile photo placeholder card */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:120ms]">
            <div
              className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-cyan-400/25 via-electric/15 to-transparent blur-2xl"
              aria-hidden="true"
            />
            <div className="glass-card relative overflow-hidden p-6 sm:p-8">
              <div className="grid-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="relative flex justify-center">
                <div className="relative">
                  <div
                    className="absolute -inset-3 animate-spin-slow rounded-full border border-dashed border-cyan-400/25"
                    aria-hidden="true"
                  />
                  <InitialsAvatar name={name} src={profile?.avatarUrl} size="xl" />
                </div>
              </div>

              <div className="relative mt-6 text-center">
                <p className="font-display text-lg font-semibold text-white">{name}</p>
                <p className="mt-1 text-sm text-cyan-200/90">{course}</p>
                <p className="mt-3 text-xs text-slate-400">
                  Profile photo placeholder — a personal photo can be added from the admin dashboard.
                </p>
              </div>

              <div className="relative mt-6 grid grid-cols-2 gap-2.5">
                {(profile?.email && profile?.email.length > 0) && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    {profile.email}
                  </a>
                )}
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Programme</p>
                  <p className="mt-1 text-xs font-semibold text-slate-200">Integrated MSc</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Specialisation</p>
                  <p className="mt-1 text-xs font-semibold text-slate-200">Data Science</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Focus areas ---------------- */}
      <section className="section-shell mt-6 sm:mt-10">
        <div className="glass-card p-6 sm:p-8">
          <SectionHeading
            eyebrow="Focus areas"
            title="What I am passionate about"
            description="Core domains I am building depth in through coursework, research projects and self-driven practice."
          />
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {interests.map((interest, index) => {
              const Icon: LucideIcon = mapFocusIcon(interest);
              void FOCUS_AREA_ICONS;
              return (
                <div
                  key={interest}
                  className="animate-fade-up rounded-xl border border-white/10 bg-navy-950/50 p-4 transition hover:border-cyan-400/30"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <Icon className="h-5 w-5 text-cyan-300" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-slate-100">{interest}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- Featured projects ---------------- */}
      <section className="section-shell mt-16 sm:mt-20">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Selected work"
            title="Featured projects"
            description="Applied data science and AI projects spanning climate intelligence, retrieval-augmented generation and deep learning research."
          />
          <Link to="/projects" className="btn-secondary btn-sm shrink-0 self-start sm:self-auto">
            All projects
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {featured.length > 0 ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((project) => (
              <ProjectCard key={project.id} project={project} compact />
            ))}
          </div>
        ) : (
          <StatusBanner tone="info" className="mt-8">
            Projects will appear here once they are added from the admin dashboard.
          </StatusBanner>
        )}
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="section-shell mt-16 sm:mt-20">
        <div className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-navy-900 via-navy-850 to-blue-950 p-8 sm:p-12">
          <div className="grid-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow">Open to opportunities</p>
              <h2 className="mt-3 text-2xl font-bold sm:text-3xl">Let&apos;s connect</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                Interested in data science internships, research collaborations or analytics projects? I would love to
                hear from you.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/contact" className="btn-primary">
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                Get in touch
              </Link>
              <Link to="/about" className="btn-secondary">
                More about me
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
