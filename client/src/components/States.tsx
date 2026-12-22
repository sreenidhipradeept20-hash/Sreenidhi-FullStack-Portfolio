import type { ReactNode } from 'react';
import { AlertTriangle, Info, Loader2, RefreshCw, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { cx } from '../lib/format';

export function LoadingState({ label = 'Loading…', className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cx('flex flex-col items-center justify-center gap-3 py-16 text-slate-400', className)}
    >
      <Loader2 className="h-8 w-8 animate-spin text-cyan-300" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="glass-card mx-auto my-8 flex max-w-xl flex-col items-center gap-4 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-300">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-2 break-words text-sm text-slate-400">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass-card flex flex-col items-center gap-3 px-6 py-12 text-center">
      {icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-300">
          {icon}
        </div>
      )}
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

type BannerTone = 'info' | 'warning' | 'error' | 'success';

const BANNER_STYLES: Record<BannerTone, { wrapper: string; icon: ReactNode }> = {
  info: {
    wrapper: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-50',
    icon: <Info className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />,
  },
  warning: {
    wrapper: 'border-amber-400/30 bg-amber-400/10 text-amber-50',
    icon: <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />,
  },
  error: {
    wrapper: 'border-rose-400/30 bg-rose-500/10 text-rose-50',
    icon: <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />,
  },
  success: {
    wrapper: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-50',
    icon: <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />,
  },
};

export function StatusBanner({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: BannerTone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const styles = BANNER_STYLES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx('flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm', styles.wrapper, className)}
    >
      {styles.icon}
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={cx('break-words leading-relaxed', title && 'mt-0.5 opacity-90')}>{children}</div>
      </div>
    </div>
  );
}
