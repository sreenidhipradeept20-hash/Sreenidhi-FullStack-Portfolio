import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Cpu,
  FolderKanban,
  GraduationCap,
  Mail,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { SectionHeading } from '../components/FormField';
import { InitialsAvatar } from '../components/InitialsAvatar';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/States';
import { SocialLinks } from '../components/SocialLinks';
import { usePortfolio } from '../context/PortfolioContext';
import { FOCUS_AREA_FALLBACKS, mapFocusIcon } from '../lib/focus';

const FALLBACK_BIO =
  'I am a 4th-year Integrated MSc Data Science student with a strong interest in data science, artificial intelligence and machine learning. This portfolio brings together my work in climate intelligence, retrieval-augmented generation and deep learning research.';

export default function About() {
  const { data, loading, error, reload } = usePortfolio();

  const header = (
    <PageHeader
      eyebrow="About Me"
      title="The student behind the data"
      description="An academic snapshot of who I am, what I am studying and the topics I am passionate about."
    />
  );

  if (loading && !data) {
    return (
      <>
        {header}
        <section className="section-shell py-6">
          <LoadingState label="Loading profile…" />
        </section>
      </>
    );
  }

  if (!data) {
    return (
      <>
        {header}
        <section className="section-shell py-6">
          <ErrorState
            title="Could not load the profile"
            message={error ?? 'The portfolio API did not return any data.'}
            onRetry={() => void reload()}
          />
        </section>
      </>
    );
  }

  const profile = data.profile;
  const name = profile?.fullName || 'Sreenidhi Pradeep T.';
  const course = profile?.course || 'Integrated MSc Data Science';
  const headline = profile?.headline || '4th-year Integrated MSc Data Science student';
  const interests = profile && profile.interests.length > 0 ? profile.interests : FOCUS_AREA_FALLBACKS;
  const bio = profile?.bio?.trim() || FALLBACK_BIO;
  const paragraphs = bio
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  const exploreLinks = [
    {
      to: '/projects',
      title: 'Projects',
      description:
        data.projects.length > 0
          ? `${data.projects.length} project${data.projects.length === 1 ? '' : 's'} across applied data science and AI.`
          : 'Applied data science and AI projects.',
      icon: FolderKanban,
    },
    {
      to: '/skills',
      title: 'Skills',
      description: `${data.skills.length} skill${data.skills.length === 1 ? '' : 's'} tracked across technical areas.`,
      icon: Cpu,
    },
    {
      to: '/education',
      title: 'Education',
      description: 'Academic programme and progression details.',
      icon: GraduationCap,
    },
    {
      to: '/certifications',
      title: 'Certifications',
      description:
        data.certifications.length > 0
          ? `${data.certifications.length} certification${data.certifications.length === 1 ? '' : 's'} listed.`
          : 'Professional certifications and credentials.',
      icon: Award,
    },
    {
      to: '/contact',
      title: 'Contact',
      description: 'Send a message directly through the contact form.',
      icon: Mail,
    },
  ];

  return (
    <>
      {header}

      <section className="section-shell py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* Identity card */}
          <aside className="glass-card animate-fade-up p-6 text-center">
            <div className="flex justify-center">
              <InitialsAvatar name={name} src={profile?.avatarUrl} size="lg" />
            </div>
            <h2 className="mt-4 text-xl font-semibold">{name}</h2>
            <p className="mt-1 text-sm text-cyan-200/90">{headline}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <span className="chip">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                {course}
              </span>
              <span className="chip-neutral">4th Year</span>
            </div>
            {profile?.location && <p className="mt-3 text-xs text-slate-400">{profile.location}</p>}
            {profile && <SocialLinks profile={profile} className="mt-5 flex flex-wrap justify-center gap-2" />}
            <Link to="/contact" className="btn-primary btn-sm mt-6 w-full">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Contact me
            </Link>
          </aside>

          {/* Bio */}
          <div className="glass-card animate-fade-up p-6 sm:p-8 [animation-delay:100ms]">
            <SectionHeading eyebrow="Profile" title="Who I am" />
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-7 grid gap-4 border-t border-white/5 pt-6 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Programme</p>
                <p className="mt-1 text-sm font-semibold text-slate-100">{course}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Current stage</p>
                <p className="mt-1 text-sm font-semibold text-slate-100">4th year</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Focus areas</p>
                <p className="mt-1 text-sm font-semibold text-slate-100">{interests.length} domains</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interests */}
      <section className="section-shell py-8">
        <SectionHeading
          eyebrow="Interests"
          title="Areas of interest"
          description="The domains I care about most and want to deepen through academic and applied work."
        />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {interests.map((interest, index) => {
            const Icon = mapFocusIcon(interest);
            return (
              <div
                key={interest}
                className="glass-card-hover flex animate-fade-up items-center gap-3 p-4"
                style={{ animationDelay: `${index * 40}ms` }}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-slate-100">{interest}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Explore */}
      <section className="section-shell py-8">
        <SectionHeading
          eyebrow="Keep exploring"
          title="Portfolio at a glance"
          description="Jump straight to the sections that matter for coursework review or hiring decisions."
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exploreLinks.map(({ to, title, description, icon: Icon }) => (
            <Link key={to} to={to} className="glass-card-hover group flex flex-col p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-blue-600/30 text-cyan-300 ring-1 ring-cyan-400/20">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-base font-semibold">{title}</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-400">{description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300">
                Open {title}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-shell hidden">
        <UserRound aria-hidden="true" />
        <Sparkles aria-hidden="true" />
      </section>
    </>
  );
}
