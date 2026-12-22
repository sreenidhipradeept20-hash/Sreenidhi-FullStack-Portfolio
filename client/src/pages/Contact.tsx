import { useState, type FormEvent } from 'react';
import { Clock, Loader2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { FormField, inputClass } from '../components/FormField';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, LoadingState, StatusBanner } from '../components/States';
import { SocialLinks } from '../components/SocialLinks';
import { usePortfolio } from '../context/PortfolioContext';
import { api, ApiError, errorMessage } from '../lib/api';
import { formatDate, formatPhoneHref, isValidEmail } from '../lib/format';
import type { ContactResult } from '../lib/types';

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMPTY_FORM: FormState = { name: '', email: '', subject: '', message: '' };

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};

  const name = values.name.trim();
  if (!name) errors.name = 'Please enter your name.';
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters.';
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.';

  const email = values.email.trim();
  if (!email) errors.email = 'Please enter your email address.';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address, like name@example.com.';
  else if (email.length > 254) errors.email = 'Email must be 254 characters or fewer.';

  const subject = values.subject.trim();
  if (subject.length > 150) errors.subject = 'Subject must be 150 characters or fewer.';

  const message = values.message.trim();
  if (!message) errors.message = 'Please write a message.';
  else if (message.length < 10) errors.message = 'Message must be at least 10 characters.';
  else if (message.length > 3000) errors.message = 'Message must be 3000 characters or fewer.';

  return errors;
}

export default function Contact() {
  const { data, loading, error, reload } = usePortfolio();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<ContactResult | null>(null);

  const header = (
    <PageHeader
      eyebrow="Contact"
      title="Let's connect"
      description="Have a question about my work, a research collaboration or a role? Send a message and it will be stored securely in the portfolio database."
    />
  );

  if (loading && !data) {
    return (
      <>
        {header}
        <section className="section-shell py-6">
          <LoadingState label="Loading contact details…" />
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
            title="Could not load contact details"
            message={error ?? 'The portfolio API did not return any data.'}
            onRetry={() => void reload()}
          />
        </section>
      </>
    );
  }

  const profile = data.profile;
  const savingAvailable = data.source === 'database';

  const setField = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    if (success) setSuccess(null);
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (!savingAvailable) {
      setSubmitError(
        'Messages cannot be saved because the portfolio is currently running without its database. No message was sent. Please try again later or reach out directly by email.',
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await api.sendContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim() || undefined,
        message: form.message.trim(),
      });
      setSuccess(result);
      setForm(EMPTY_FORM);
      setErrors({});
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setSubmitError(
          'The contact database is not available right now, so your message was not saved. Please try again later.',
        );
      } else {
        setSubmitError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const hasDirectDetails = Boolean(profile?.email || profile?.phone || profile?.location);

  return (
    <>
      {header}

      <section className="section-shell py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* Contact details */}
          <aside className="glass-card animate-fade-up p-6">
            <h2 className="text-lg font-semibold">Contact details</h2>
            <p className="mt-1 text-sm text-slate-400">The fastest ways to reach me directly.</p>

            {hasDirectDetails ? (
              <ul className="mt-5 space-y-4 text-sm">
                {profile?.email && (
                  <li className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Email</p>
                      <a
                        href={`mailto:${profile.email}`}
                        className="mt-0.5 block break-words text-slate-200 transition hover:text-cyan-300"
                      >
                        {profile.email}
                      </a>
                    </div>
                  </li>
                )}
                {profile?.phone && (
                  <li className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Phone</p>
                      <a
                        href={formatPhoneHref(profile.phone)}
                        className="mt-0.5 block text-slate-200 transition hover:text-cyan-300"
                      >
                        {profile.phone}
                      </a>
                    </div>
                  </li>
                )}
                {profile?.location && (
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Location</p>
                      <p className="mt-0.5 text-slate-200">{profile.location}</p>
                    </div>
                  </li>
                )}
              </ul>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-slate-500">
                Direct contact details are not published yet. In the meantime, use the form to send a message.
              </p>
            )}

            {profile && <SocialLinks profile={profile} className="mt-5 flex flex-wrap gap-2" />}

            <div className="mt-6 rounded-xl border border-white/5 bg-white/[0.02] p-4 text-xs leading-relaxed text-slate-400">
              <p className="flex items-center gap-1.5 font-semibold text-slate-300">
                <Clock className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                How messages are handled
              </p>
              <p className="mt-1.5">
                Messages are saved to the portfolio database and appear in the admin dashboard, where they can be
                marked as read or archived.
              </p>
            </div>
          </aside>

          {/* Form */}
          <div className="glass-card animate-fade-up p-6 [animation-delay:100ms] sm:p-8">
            <h2 className="text-lg font-semibold">Send a message</h2>
            <p className="mt-1 text-sm text-slate-400">Fields marked with * are required.</p>

            {!savingAvailable && (
              <StatusBanner tone="warning" title="Saving is currently unavailable" className="mt-5">
                The portfolio is running without its database, so messages cannot be stored yet. The form still
                validates your input — connect Supabase to enable saving (see the README).
              </StatusBanner>
            )}

            {success && (
              <StatusBanner tone="success" title="Message sent" className="mt-5">
                <p>
                  {success.message} Reference:{' '}
                  <span className="break-all font-mono text-xs">{success.id}</span>
                  {success.createdAt ? ` · ${formatDate(success.createdAt)}` : ''}
                </p>
              </StatusBanner>
            )}

            {submitError && (
              <StatusBanner tone="error" title="Message not sent" className="mt-5">
                {submitError}
              </StatusBanner>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="contact-name" label="Name" required error={errors.name}>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={(event) => setField('name', event.target.value)}
                    className={inputClass(Boolean(errors.name))}
                    placeholder="Your full name"
                    autoComplete="name"
                    maxLength={100}
                    aria-invalid={errors.name ? true : undefined}
                    disabled={submitting}
                  />
                </FormField>

                <FormField id="contact-email" label="Email" required error={errors.email}>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={(event) => setField('email', event.target.value)}
                    className={inputClass(Boolean(errors.email))}
                    placeholder="you@example.com"
                    autoComplete="email"
                    maxLength={254}
                    aria-invalid={errors.email ? true : undefined}
                    disabled={submitting}
                  />
                </FormField>
              </div>

              <FormField
                id="contact-subject"
                label="Subject"
                error={errors.subject}
                hint="Optional — e.g. research collaboration, internship opportunity"
              >
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={form.subject}
                  onChange={(event) => setField('subject', event.target.value)}
                  className={inputClass(Boolean(errors.subject))}
                  placeholder="What is this about?"
                  maxLength={150}
                  aria-invalid={errors.subject ? true : undefined}
                  disabled={submitting}
                />
              </FormField>

              <FormField
                id="contact-message"
                label="Message"
                required
                error={errors.message}
                hint="10 to 3000 characters."
              >
                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  value={form.message}
                  onChange={(event) => setField('message', event.target.value)}
                  className={inputClass(Boolean(errors.message))}
                  placeholder="Write your message here…"
                  maxLength={3000}
                  aria-invalid={errors.message ? true : undefined}
                  disabled={submitting}
                />
              </FormField>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  {submitting ? 'Sending…' : 'Send message'}
                </button>
                <p className="text-xs text-slate-500">Your message is only marked as sent after the server confirms it was stored.</p>
              </div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
