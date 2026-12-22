import { useMemo, useState } from 'react';
import { FolderKanban, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ProjectCard } from '../components/ProjectCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { usePortfolio } from '../context/PortfolioContext';

export default function Projects() {
  const { data, loading, error, reload, refreshing } = usePortfolio();
  const [category, setCategory] = useState<string>('All');

  const projects = data?.projects ?? [];

  const categories = useMemo(() => {
    const unique: string[] = [];
    for (const project of projects) {
      if (project.category && !unique.includes(project.category)) unique.push(project.category);
    }
    return unique;
  }, [projects]);

  const activeCategory = category !== 'All' && !categories.includes(category) ? 'All' : category;
  const visible = activeCategory === 'All' ? projects : projects.filter((p) => p.category === activeCategory);

  const header = (
    <PageHeader
      eyebrow="Projects"
      title="Work in data science & AI"
      description="Selected academic and research projects — climate intelligence, retrieval-augmented generation and deep learning."
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip-neutral">
          {projects.length} project{projects.length === 1 ? '' : 's'}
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
          <LoadingState label="Loading projects…" />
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
            title="Could not load projects"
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
        {projects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-6 w-6" aria-hidden="true" />}
            title="No projects published yet"
            description="Projects added in the admin dashboard will appear here."
          />
        ) : (
          <>
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects by category">
                {['All', ...categories].map((item) => {
                  const isActive = item === activeCategory;
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setCategory(item)}
                      className={
                        isActive
                          ? 'btn-primary btn-sm'
                          : 'btn-secondary btn-sm'
                      }
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            )}

            {visible.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="h-6 w-6" aria-hidden="true" />}
                title="No projects in this category"
                description="Try another category or view all projects."
                action={
                  <button type="button" className="btn-secondary btn-sm" onClick={() => setCategory('All')}>
                    Show all projects
                  </button>
                }
              />
            ) : (
              <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((project, index) => (
                  <div key={project.id} className="animate-fade-up" style={{ animationDelay: `${index * 60}ms` }}>
                    <ProjectCard project={project} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
