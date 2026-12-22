import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Cpu,
  Database,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { ErrorState, LoadingState, StatusBanner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { usePortfolio } from '../context/PortfolioContext';
import { useToast } from '../context/ToastContext';
import { api, errorMessage } from '../lib/api';
import { cx } from '../lib/format';
import type { HealthStatus, ResourceKey } from '../lib/types';
import AdminLogin from './AdminLogin';
import { MessagesPanel } from './admin/MessagesPanel';
import { ProfileForm } from './admin/ProfileForm';
import { RESOURCE_CONFIGS } from './admin/ResourceConfigs';
import { ResourceManager } from './admin/ResourceManager';

type TabId = 'overview' | 'profile' | ResourceKey | 'messages';

const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'skills', label: 'Skills', icon: Cpu },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'messages', label: 'Messages', icon: Inbox },
];

export default function Admin() {
  const { status } = useAuth();

  if (status === 'checking') {
    return (
      <section className="section-shell py-16">
        <LoadingState label="Checking admin session…" />
      </section>
    );
  }

  if (status !== 'authenticated') return <AdminLogin />;

  return <AdminDashboard />;
}

function Overview({ token, onNavigate }: { token: string; onNavigate: (tab: TabId) => void }) {
  const { data, loading, error, reload, refreshing } = usePortfolio();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [messageCounts, setMessageCounts] = useState<{ total: number; unread: number } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setHealthLoading(true);
    api
      .fetchHealth()
      .then((result) => {
        if (cancelled) return;
        setHealth(result);
        setHealthError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setHealth(null);
        setHealthError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setHealthLoading(false);
      });
    api
      .listMessages(token)
      .then(({ items }) => {
        if (cancelled) return;
        setMessageCounts({ total: items.length, unread: items.filter((item) => item.status === 'new').length });
      })
      .catch(() => {
        if (!cancelled) setMessageCounts(null);
      });
    return () => {
      cancelled = true;
    };
  }, [token, tick]);

  const refreshAll = () => {
    void reload({ silent: true });
    setTick((value) => value + 1);
  };

  if (loading && !data) {
    return <LoadingState label="Loading dashboard…" />;
  }

  if (!data) {
    return (
      <ErrorState
        title="Could not load dashboard data"
        message={error ?? 'The portfolio API did not return any data.'}
        onRetry={() => void reload()}
      />
    );
  }

  const stats: Array<{ id: TabId; label: string; value: number; hint: string; icon: LucideIcon }> = [
    { id: 'projects', label: 'Projects', value: data.projects.length, hint: 'Published project entries', icon: FolderKanban },
    { id: 'skills', label: 'Skills', value: data.skills.length, hint: 'Grouped by category', icon: Cpu },
    { id: 'education', label: 'Education', value: data.education.length, hint: 'Academic timeline entries', icon: GraduationCap },
    { id: 'certifications', label: 'Certifications', value: data.certifications.length, hint: 'Listed credentials', icon: Award },
    {
      id: 'messages',
      label: 'Messages',
      value: messageCounts?.total ?? 0,
      hint: messageCounts ? `${messageCounts.unread} unread` : 'Contact form inbox',
      icon: Inbox,
    },
  ];

  const dbState: { tone: 'success' | 'warning' | 'error'; label: string; detail: string } = !health
    ? {
        tone: 'warning',
        label: healthLoading ? 'Checking database…' : 'Database status unavailable',
        detail: healthError ?? 'The health check is still running.',
      }
    : !health.database.configured
      ? {
          tone: 'warning',
          label: 'Supabase not configured',
          detail:
            health.database.details ??
            'Connect Supabase in Settings → Supabase to enable database storage and admin management.',
        }
      : health.database.tablesReady === false
        ? {
            tone: 'error',
            label: 'Schema not applied',
            detail: health.database.details ?? 'Run supabase/schema.sql in your Supabase project to create the portfolio tables.',
          }
        : health.database.tablesReady === true
          ? {
              tone: 'success',
              label: 'Connected to Supabase PostgreSQL',
              detail: 'Database tables are reachable and public content is served from the database.',
            }
          : {
              tone: 'warning',
              label: 'Database check incomplete',
              detail: health.database.details ?? 'The health check could not confirm the table state.',
            };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Overview</h2>
          <p className="mt-1 text-sm text-slate-400">A snapshot of portfolio content, messages and the database connection.</p>
        </div>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={refreshAll}
          disabled={refreshing || healthLoading}
        >
          <RefreshCw className={cx('h-3.5 w-3.5', (refreshing || healthLoading) && 'animate-spin')} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error && (
        <StatusBanner tone="error" title="Portfolio refresh failed">
          {error}
        </StatusBanner>
      )}

      {data.source === 'static-baseline' && data.notice && (
        <StatusBanner tone="warning" title="Serving baseline content">
          {data.notice}
        </StatusBanner>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ id, label, value, hint, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            className="glass-card-hover flex items-center gap-4 p-5 text-left"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-blue-600/30 text-cyan-300 ring-1 ring-cyan-400/20">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-2xl font-bold text-white">{value}</span>
              <span className="block text-sm font-semibold text-slate-200">{label}</span>
              <span className="block text-xs text-slate-500">{hint}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="glass-card p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20">
            <Database className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold">Database connection</h3>
            <p className="mt-1 text-sm text-slate-400">{dbState.detail}</p>
          </div>
        </div>
        <div className="mt-4">
          <StatusBanner tone={dbState.tone}>{dbState.label}</StatusBanner>
        </div>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { user, token, logout } = useAuth();
  const { reload } = usePortfolio();
  const toast = useToast();
  const [tab, setTab] = useState<TabId>('overview');

  if (!token || !user) {
    return (
      <section className="section-shell py-16">
        <LoadingState label="Preparing dashboard…" />
      </section>
    );
  }

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out.');
  };

  const handleChanged = () => {
    void reload({ silent: true });
  };

  let content: ReactNode;
  if (tab === 'overview') {
    content = <Overview token={token} onNavigate={setTab} />;
  } else if (tab === 'profile') {
    content = <ProfileForm token={token} onChanged={handleChanged} />;
  } else if (tab === 'messages') {
    content = <MessagesPanel token={token} />;
  } else {
    content = <ResourceManager key={tab} config={RESOURCE_CONFIGS[tab]} token={token} onChanged={handleChanged} />;
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="grid-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="section-shell relative py-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="animate-fade-up">
              <p className="eyebrow">Admin Dashboard</p>
              <div className="mt-2 h-px w-14 bg-gradient-to-r from-cyan-400 to-transparent" aria-hidden="true" />
              <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Portfolio control centre</h1>
              <p className="mt-2 text-sm text-slate-400">
                Signed in as <span className="font-semibold text-slate-200">{user.email}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/" className="btn-secondary btn-sm">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View portfolio
              </Link>
              <button type="button" className="btn-secondary btn-sm" onClick={() => void handleLogout()}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>

          <nav className="mt-8 flex flex-wrap gap-2" aria-label="Admin sections">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={tab === id ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </section>

      <section className="section-shell py-8 sm:py-10">{content}</section>
    </>
  );
}
