import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Save, UserRound } from 'lucide-react';
import { FormField, inputClass } from '../../components/FormField';
import { StatusBanner } from '../../components/States';
import { usePortfolio } from '../../context/PortfolioContext';
import { useToast } from '../../context/ToastContext';
import { api, errorMessage } from '../../lib/api';
import { isValidEmail, isValidHttpUrl, parseLines } from '../../lib/format';
import type { Profile } from '../../lib/types';

type FormState = Record<string, string>;
type FormErrors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function initialForm(profile: Profile | null): FormState {
  return {
    fullName: profile?.fullName ?? '',
    headline: profile?.headline ?? '',
    course: profile?.course ?? '',
    tagline: profile?.tagline ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
    location: profile?.location ?? '',
    avatarUrl: profile?.avatarUrl ?? '',
    resumeUrl: profile?.resumeUrl ?? '',
    bio: profile?.bio ?? '',
    interests: (profile?.interests ?? []).join('\n'),
    githubUrl: profile?.githubUrl ?? '',
    linkedinUrl: profile?.linkedinUrl ?? '',
    websiteUrl: profile?.websiteUrl ?? '',
  };
}

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!values.fullName.trim()) errors.fullName = 'Full name is required.';
  else if (values.fullName.trim().length < 2) errors.fullName = 'Full name must be at least 2 characters.';
  else if (values.fullName.trim().length > 120) errors.fullName = 'Full name must be 120 characters or fewer.';

  const email = values.email.trim();
  if (email && !isValidEmail(email)) errors.email = 'Enter a valid email address.';

  const urlFields: Array<[keyof FormState, string]> = [
    ['avatarUrl', 'Profile photo URL'],
    ['resumeUrl', 'Resume URL'],
    ['githubUrl', 'GitHub URL'],
    ['linkedinUrl', 'LinkedIn URL'],
    ['websiteUrl', 'Website URL'],
  ];
  for (const [key, label] of urlFields) {
    const value = values[key].trim();
    if (value && !isValidHttpUrl(value)) {
      errors[key] = `${label} must start with http:// or https://.`;
    }
  }

  return errors;
}

const inputMax: Record<string, number> = {
  fullName: 120,
  headline: 160,
  course: 160,
  tagline: 300,
  email: 254,
  phone: 40,
  location: 120,
  avatarUrl: 600,
  resumeUrl: 600,
  githubUrl: 600,
  linkedinUrl: 600,
  websiteUrl: 600,
  bio: 4000,
};

interface ProfileFormProps {
  token: string;
  onChanged: () => void;
}

export function ProfileForm({ token, onChanged }: ProfileFormProps) {
  const { data, reload } = usePortfolio();
  const toast = useToast();

  const profile = data?.profile ?? null;
  const [form, setForm] = useState<FormState>(() => initialForm(profile));
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  // Reload the form whenever the persisted profile changes (initial load or after a refresh).
  useEffect(() => {
    setForm(initialForm(profile));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, profile?.updatedAt]);

  const setField = (key: string, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please fix the highlighted fields before saving.');
      return;
    }

    setSaving(true);
    try {
      await api.updateProfile(token, {
        fullName: form.fullName?.trim() ?? '',
        headline: form.headline?.trim() ?? '',
        course: form.course?.trim() ?? '',
        tagline: form.tagline?.trim() ?? '',
        bio: form.bio?.trim() ?? '',
        email: form.email?.trim() ?? '',
        phone: form.phone?.trim() ?? '',
        location: form.location?.trim() ?? '',
        avatarUrl: form.avatarUrl?.trim() ?? '',
        resumeUrl: form.resumeUrl?.trim() ?? '',
        interests: parseLines(form.interests ?? ''),
        githubUrl: form.githubUrl?.trim() ?? '',
        linkedinUrl: form.linkedinUrl?.trim() ?? '',
        websiteUrl: form.websiteUrl?.trim() ?? '',
      });
      toast.success('Profile updated.');
      onChanged();
      await reload({ silent: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const textField = (
    key: string,
    label: string,
    opts: { placeholder?: string; hint?: string; required?: boolean; url?: boolean; email?: boolean; fullWidth?: boolean } = {},
  ) => (
    <FormField
      key={key}
      id={`profile-${key}`}
      label={label}
      error={errors[key]}
      hint={opts.hint}
      required={opts.required}
      className={opts.fullWidth ? 'sm:col-span-2' : undefined}
    >
      <input
        id={`profile-${key}`}
        type={opts.email ? 'email' : 'text'}
        value={form[key] ?? ''}
        onChange={(event) => setField(key, event.target.value)}
        className={inputClass(Boolean(errors[key]))}
        placeholder={opts.placeholder}
        maxLength={inputMax[key]}
        aria-invalid={errors[key] ? true : undefined}
        disabled={saving}
      />
    </FormField>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Profile</h2>
          <p className="mt-1 text-sm text-slate-400">
            Identity, contact details and bio shown across the public portfolio pages.
          </p>
        </div>
        <button type="submit" className="btn-primary btn-sm" disabled={saving}>
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>

      {data?.source === 'static-baseline' ? (
        <StatusBanner tone="warning" title="Database not connected" className="mt-5">
          The profile shown below comes from the built-in baseline. Saving requires a connected Supabase database.
        </StatusBanner>
      ) : (
        <StatusBanner tone="info" className="mt-5">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Only fill in information you want publicly visible — never invent university details, marks or dates.
          </span>
        </StatusBanner>
      )}

      <div className="glass-card mt-5 p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Identity</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {textField('fullName', 'Full name', { required: true, placeholder: 'Sreenidhi Pradeep T.' })}
          {textField('headline', 'Headline', { placeholder: '4th-year Integrated MSc Data Science student' })}
          {textField('course', 'Course / programme', { placeholder: 'Integrated MSc Data Science' })}
          {textField('tagline', 'Tagline', { placeholder: 'Short one-line tagline for the homepage hero' })}
        </div>
      </div>

      <div className="glass-card mt-5 p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Contact & links</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {textField('email', 'Email', { email: true, placeholder: 'you@example.com' })}
          {textField('phone', 'Phone', { placeholder: '+91 …' })}
          {textField('location', 'Location', { placeholder: 'City, Country' })}
          {textField('resumeUrl', 'Resume URL', { url: true, placeholder: 'https://…' })}
          {textField('githubUrl', 'GitHub URL', { url: true, placeholder: 'https://github.com/…' })}
          {textField('linkedinUrl', 'LinkedIn URL', { url: true, placeholder: 'https://www.linkedin.com/in/…' })}
          {textField('websiteUrl', 'Website URL', { url: true, placeholder: 'https://…' })}
          {textField('avatarUrl', 'Profile photo URL', {
            url: true,
            placeholder: 'https://…',
            hint: 'Leave empty to show the initials placeholder. Use your own photo only.',
          })}
        </div>
      </div>

      <div className="glass-card mt-5 p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">About & interests</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <FormField
            id="profile-bio"
            label="Bio"
            error={errors.bio}
            hint="Shown on the About page. Separate paragraphs with a blank line."
            className="sm:col-span-2"
          >
            <textarea
              id="profile-bio"
              rows={6}
              value={form.bio ?? ''}
              onChange={(event) => setField('bio', event.target.value)}
              className={inputClass(Boolean(errors.bio))}
              placeholder="A short introduction about who you are and what you study."
              maxLength={4000}
              disabled={saving}
            />
          </FormField>

          <FormField
            id="profile-interests"
            label="Areas of interest"
            error={errors.interests}
            hint="One interest per line (up to 20). Shown on the homepage and About page."
            className="sm:col-span-2"
          >
            <textarea
              id="profile-interests"
              rows={7}
              value={form.interests ?? ''}
              onChange={(event) => setField('interests', event.target.value)}
              className={inputClass(Boolean(errors.interests))}
              placeholder={'Data Science\nArtificial Intelligence\nMachine Learning'}
              disabled={saving}
            />
          </FormField>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  );
}

// Keeps the client-side email regex in sync with the shared formatter; referenced to avoid unused warnings.
void EMAIL_PATTERN;
