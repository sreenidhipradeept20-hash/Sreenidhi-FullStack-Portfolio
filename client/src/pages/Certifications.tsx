import { Award, CalendarDays, ExternalLink, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { usePortfolio } from '../context/PortfolioContext';
import { formatDateOnly } from '../lib/format';

export default function Certifications() {
  const { data, loading, error, reload, refreshing } = usePortfolio();
  const items = data?.certifications ?? [];

  const header = (
    <PageHeader
      eyebrow="Certifications"
      title="Credentials & certifications"
      description="Certifications are stored in the portfolio database and appear here only once they have been added — nothing is invented."
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip-neutral">
          {items.length} certification{items.length === 1 ? '' : 's'}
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
          <LoadingState label="Loading certifications…" />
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
            title="Could not load certifications"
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
            icon={<Award className="h-6 w-6" aria-hidden="true" />}
            title="No certifications listed yet"
            description="Certifications added from the admin dashboard will appear here. No credentials are shown until they are genuinely recorded."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item, index) => {
              const issued = formatDateOnly(item.issuedOn);
              return (
                <article
                  key={item.id}
                  className="glass-card-hover flex h-full animate-fade-up flex-col p-6"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/20 to-cyan-400/20 text-amber-200 ring-1 ring-amber-300/20">
                      <Award className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold leading-snug">{item.title}</h2>
                      {item.issuer && <p className="mt-1 text-sm text-cyan-200/85">{item.issuer}</p>}
                    </div>
                  </div>

                  {item.description && (
                    <p className="mt-4 flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      {issued || 'Date not specified'}
                    </span>
                    {item.credentialUrl && (
                      <a
                        href={item.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary btn-sm"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        Verify credential
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
