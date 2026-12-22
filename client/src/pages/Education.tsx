import { Award, Building2, CalendarRange, GraduationCap, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { usePortfolio } from '../context/PortfolioContext';
import { yearRange } from '../lib/format';

export default function Education() {
  const { data, loading, error, reload, refreshing } = usePortfolio();
  const items = data?.education ?? [];

  const header = (
    <PageHeader
      eyebrow="Education"
      title="Academic journey"
      description="The programme, progression and academic details maintained in the portfolio database."
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip-neutral">
          {items.length} entr{items.length === 1 ? 'y' : 'ies'}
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
          <LoadingState label="Loading education details…" />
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
            title="Could not load education details"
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
        {items.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" aria-hidden="true" />}
            title="No education details added yet"
            description="Education records added in the admin dashboard will appear here."
          />
        ) : (
          <ol className="relative space-y-6 border-l border-white/10 pl-6 sm:pl-8">
            {items.map((item, index) => {
              const years = yearRange(item.startYear, item.endYear);
              const hasDetails = Boolean(
                item.institution || item.field || years || item.grade || item.description,
              );
              const isOngoing = Boolean(item.status && /ongoing|pursuing|current|progress/i.test(item.status));

              return (
                <li key={item.id} className="relative animate-fade-up" style={{ animationDelay: `${index * 70}ms` }}>
                  <span
                    className="absolute -left-[33px] top-6 flex h-4 w-4 items-center justify-center rounded-full border-2 border-navy-950 bg-gradient-to-br from-cyan-400 to-blue-500 shadow-glow sm:-left-[41px]"
                    aria-hidden="true"
                  />
                  <article className="glass-card p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold">{item.degree}</h2>
                        {item.field && <p className="mt-1 text-sm text-cyan-200/85">{item.field}</p>}
                      </div>
                      {item.status && (
                        <span className={isOngoing ? 'chip-success' : 'chip-neutral'}>{item.status}</span>
                      )}
                    </div>

                    <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                      {item.institution && (
                        <div className="flex items-start gap-2.5">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Institution
                            </dt>
                            <dd className="mt-0.5 text-sm text-slate-200">{item.institution}</dd>
                          </div>
                        </div>
                      )}
                      {years && (
                        <div className="flex items-start gap-2.5">
                          <CalendarRange className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Duration
                            </dt>
                            <dd className="mt-0.5 text-sm text-slate-200">{years}</dd>
                          </div>
                        </div>
                      )}
                      {item.grade && (
                        <div className="flex items-start gap-2.5">
                          <Award className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Result / Grade
                            </dt>
                            <dd className="mt-0.5 text-sm text-slate-200">{item.grade}</dd>
                          </div>
                        </div>
                      )}
                    </dl>

                    {item.description && (
                      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-400">
                        {item.description}
                      </p>
                    )}

                    {!hasDetails && (
                      <p className="mt-3 text-sm text-slate-500">
                        Institution, dates and grades will be added from the admin dashboard.
                      </p>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}
