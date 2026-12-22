import { Cpu, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { usePortfolio } from '../context/PortfolioContext';
import type { Skill } from '../lib/types';

interface SkillGroup {
  category: string;
  order: number;
  skills: Skill[];
}

function groupSkills(skills: Skill[]): SkillGroup[] {
  const groups = new Map<string, SkillGroup>();
  for (const skill of skills) {
    const category = skill.category || 'General';
    const existing = groups.get(category);
    if (existing) {
      existing.skills.push(skill);
      existing.order = Math.min(existing.order, skill.sortOrder);
    } else {
      groups.set(category, { category, order: skill.sortOrder, skills: [skill] });
    }
  }
  return [...groups.values()].sort((a, b) => a.order - b.order || a.category.localeCompare(b.category));
}

export default function Skills() {
  const { data, loading, error, reload, refreshing } = usePortfolio();

  const skills = data?.skills ?? [];
  const grouped = groupSkills(skills);

  const header = (
    <PageHeader
      eyebrow="Skills"
      title="Technical toolkit"
      description="Tools, languages and concepts I work with across data science, machine learning and AI."
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip-neutral">
          {skills.length} skill{skills.length === 1 ? '' : 's'}
        </span>
        <span className="chip-neutral">
          {grouped.length} categor{grouped.length === 1 ? 'y' : 'ies'}
        </span>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => void reload({ silent: true })}
          disabled={loading || refreshing}
        >
          <RefreshCw className={loading || refreshing ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} aria-hidden="true" />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    </PageHeader>
  );

  if (loading && !data) {
    return (
      <>
        {header}
        <section className="section-shell py-6">
          <LoadingState label="Loading skills…" />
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
            title="Could not load skills"
            message={error ?? 'The portfolio API did not return any data.'}
            onRetry={() => void reload()}
          />
        </section>
      </>
    );
  }

  return (
    <>
      {header}

      <section className="section-shell py-8 sm:py-10">
        {skills.length === 0 ? (
          <EmptyState
            icon={<Cpu className="h-6 w-6" aria-hidden="true" />}
            title="No skills added yet"
            description="Skills added in the admin dashboard will appear here."
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {grouped.map((group, groupIndex) => (
              <div
                key={group.category}
                className="glass-card animate-fade-up p-6"
                style={{ animationDelay: `${groupIndex * 60}ms` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">{group.category}</h2>
                  <span className="chip">{group.skills.length}</span>
                </div>
                <ul className="mt-5 space-y-4">
                  {group.skills.map((skill) => (
                    <li key={skill.id}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-slate-100">{skill.name}</span>
                        {skill.level !== null && (
                          <span className="text-xs font-semibold text-cyan-300">{skill.level}%</span>
                        )}
                      </div>
                      {skill.level !== null && (
                        <div
                          className="mt-2 h-2 overflow-hidden rounded-full bg-white/5"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={skill.level}
                          aria-label={`${skill.name} proficiency`}
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                            style={{ width: `${Math.min(100, Math.max(0, skill.level))}%` }}
                          />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
