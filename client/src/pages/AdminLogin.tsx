import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { FormField, inputClass } from '../components/FormField';
import { PageHeader } from '../components/PageHeader';
import { StatusBanner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, errorMessage } from '../lib/api';
import { isValidEmail } from '../lib/format';
import type { HealthStatus } from '../lib/types';

export default function AdminLogin() {
  const { login } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .fetchHealth()
      .then((result) => {
        if (!cancelled) setHealth(result);
      })
      .catch(() => {
        // The health badge is informational; a failure here should not block the login form.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = 'Email is required.';
    else if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await login(email.trim(), password);
      toast.success('Signed in as admin.');
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const databaseProblem =
    health && (!health.database.configured || health.database.tablesReady === false)
      ? health.database
      : null;

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Admin sign in"
        description="Secure access to manage projects, skills, education, certifications, messages and profile information."
      />

      <section className="section-shell py-8 sm:py-12">
        <div className="mx-auto max-w-md">
          <div className="glass-card animate-fade-up p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-blue-600/30 text-cyan-300 ring-1 ring-cyan-400/20">
                <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold">Sign in</h2>
                <p className="text-xs text-slate-400">Authenticated with Supabase Auth</p>
              </div>
            </div>

            {databaseProblem && (
              <StatusBanner tone="warning" title="Database not ready" className="mt-5">
                {databaseProblem.details ??
                  'Supabase is not fully configured yet. Connect Supabase and run supabase/schema.sql before signing in.'}
              </StatusBanner>
            )}

            {submitError && (
              <StatusBanner tone="error" title="Sign in failed" className="mt-5">
                {submitError}
              </StatusBanner>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <FormField id="admin-email" label="Email" required error={errors.email}>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (errors.email) setErrors((current) => ({ ...current, email: undefined }));
                  }}
                  className={inputClass(Boolean(errors.email))}
                  placeholder="admin@example.com"
                  autoComplete="username"
                  maxLength={254}
                  aria-invalid={errors.email ? true : undefined}
                  disabled={submitting}
                />
              </FormField>

              <FormField id="admin-password" label="Password" required error={errors.password}>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
                  }}
                  className={inputClass(Boolean(errors.password))}
                  placeholder="Your admin password"
                  autoComplete="current-password"
                  maxLength={200}
                  aria-invalid={errors.password ? true : undefined}
                  disabled={submitting}
                />
              </FormField>

              <button type="submit" className="btn-primary w-full" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="mt-5 text-xs leading-relaxed text-slate-500">
              Only allow-listed admin accounts can sign in. Access is controlled in Supabase via the{' '}
              <code className="rounded bg-white/5 px-1 py-0.5 text-[11px] text-slate-300">ADMIN_EMAILS</code>{' '}
              environment variable or the{' '}
              <code className="rounded bg-white/5 px-1 py-0.5 text-[11px] text-slate-300">admin_users</code> table
              (see the README).
            </p>
          </div>

          <div className="mt-6 text-center">
            <Link to="/" className="btn-ghost btn-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to portfolio
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
