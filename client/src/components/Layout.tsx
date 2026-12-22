import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { cx } from '../lib/format';

export const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/projects', label: 'Projects' },
  { to: '/skills', label: 'Skills' },
  { to: '/education', label: 'Education' },
  { to: '/certifications', label: 'Certifications' },
  { to: '/contact', label: 'Contact' },
] as const;

function linkClasses({ isActive }: { isActive: boolean }): string {
  return cx(
    'relative rounded-lg px-3 py-2 text-sm font-medium transition',
    isActive ? 'bg-white/5 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white',
  );
}

function Brand() {
  return (
    <Link to="/" className="group flex items-center gap-3" aria-label="Sreenidhi Pradeep T. — home">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 font-display text-sm font-bold text-navy-950 shadow-glow transition group-hover:shadow-glow-blue">
        SP
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-display text-sm font-semibold text-white sm:text-base">Sreenidhi Pradeep T.</span>
        <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-cyan-300/80">
          Data Science Portfolio
        </span>
      </span>
    </Link>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-navy-950/80 backdrop-blur-xl">
      <nav className="section-shell flex h-16 items-center justify-between gap-4" aria-label="Main navigation">
        <Brand />

        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={'end' in link ? link.end : false} className={linkClasses}>
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              cx(
                'btn btn-sm hidden sm:inline-flex',
                isActive
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-navy-950'
                  : 'border border-white/15 bg-white/5 text-slate-100 hover:border-cyan-400/40 hover:bg-white/10',
              )
            }
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Admin
          </NavLink>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/5 hover:text-white lg:hidden"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-nav" className="animate-fade-in border-t border-white/5 bg-navy-950/95 lg:hidden">
          <div className="section-shell flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={'end' in link ? link.end : false}
                className={({ isActive }) =>
                  cx(
                    'rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-cyan-400/10 text-cyan-200'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cx(
                  'mt-2 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition',
                  isActive
                    ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-navy-950'
                    : 'border border-white/10 bg-white/5 text-slate-100 hover:border-cyan-400/40',
                )
              }
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin Dashboard
            </NavLink>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t border-white/5 bg-navy-950/60">
      <div className="section-shell grid gap-10 py-12 md:grid-cols-3">
        <div>
          <Brand />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
            Academic portfolio of Sreenidhi Pradeep T. — Integrated MSc Data Science. Built with React, TypeScript,
            Tailwind CSS, Express and Supabase (PostgreSQL).
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Navigate</h3>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="text-slate-400 transition hover:text-cyan-300">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/admin" className="text-slate-400 transition hover:text-cyan-300">
                Admin
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Focus areas</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {['Data Science', 'Artificial Intelligence', 'Machine Learning', 'Deep Learning', 'NLP'].map((item) => (
              <span key={item} className="chip-neutral">
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/5">
        <div className="section-shell flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© {year} Sreenidhi Pradeep T. All rights reserved.</p>
          <p>Portfolio management system · Content managed via the admin dashboard</p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-950"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
