import { CheckCircle2, ExternalLink, FolderKanban, Github, Star } from 'lucide-react';
import { cx } from '../lib/format';
import type { Project } from '../lib/types';

interface ProjectCardProps {
  project: Project;
  compact?: boolean;
}

export function ProjectCard({ project, compact = false }: ProjectCardProps) {
  const summary = project.summary || project.description;
  const hasLinks = Boolean(project.repoUrl || project.liveUrl);

  return (
    <article className={cx('glass-card-hover flex h-full flex-col p-6', project.featured && 'border-cyan-400/25')}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-blue-600/30 text-cyan-300 ring-1 ring-cyan-400/20">
          <FolderKanban className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {project.category && <span className="chip-neutral">{project.category}</span>}
          {project.featured && (
            <span className="chip">
              <Star className="h-3 w-3" aria-hidden="true" />
              Featured
            </span>
          )}
        </div>
      </div>

      <h3 className="mt-4 text-lg font-semibold">{project.title}</h3>
      {project.subtitle && <p className="mt-1 text-sm font-medium text-cyan-200/80">{project.subtitle}</p>}

      {summary && <p className="mt-3 text-sm leading-relaxed text-slate-400">{summary}</p>}

      {!compact && project.description && project.summary && (
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-400">{project.description}</p>
      )}

      {!compact && project.highlights.length > 0 && (
        <ul className="mt-4 space-y-2">
          {project.highlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-2 text-sm text-slate-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      )}

      {project.techStack.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-1.5">
          {project.techStack.map((tech) => (
            <span key={tech} className="chip-neutral">
              {tech}
            </span>
          ))}
        </div>
      )}

      {hasLinks && (
        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/5 pt-4">
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              View code
            </a>
          )}
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Live demo
            </a>
          )}
        </div>
      )}
    </article>
  );
}
