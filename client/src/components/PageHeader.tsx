import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, children }: PageHeaderProps) {
  return (
    <section className="relative overflow-hidden border-b border-white/5">
      <div className="grid-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="section-shell relative py-12 sm:py-16">
        <div className="animate-fade-up">
          <p className="eyebrow">{eyebrow}</p>
          <div className="mt-2 h-px w-14 bg-gradient-to-r from-cyan-400 to-transparent" aria-hidden="true" />
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{title}</h1>
          {description && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-400">{description}</p>
          )}
          {children && <div className="mt-6">{children}</div>}
        </div>
      </div>
    </section>
  );
}
