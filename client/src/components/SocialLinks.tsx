import { Github, Globe, Linkedin, Mail, Phone, type LucideIcon } from 'lucide-react';
import { formatPhoneHref } from '../lib/format';
import type { Profile } from '../lib/types';

interface SocialLink {
  href: string;
  label: string;
  icon: LucideIcon;
  external: boolean;
}

/**
 * Renders only the contact/social links that actually exist on the profile —
 * never placeholder URLs. Returns null when the profile has none configured.
 */
export function SocialLinks({ profile, className }: { profile: Profile; className?: string }) {
  const links: SocialLink[] = [];
  if (profile.githubUrl) links.push({ href: profile.githubUrl, label: 'GitHub', icon: Github, external: true });
  if (profile.linkedinUrl) links.push({ href: profile.linkedinUrl, label: 'LinkedIn', icon: Linkedin, external: true });
  if (profile.websiteUrl) links.push({ href: profile.websiteUrl, label: 'Website', icon: Globe, external: true });
  if (profile.email) links.push({ href: `mailto:${profile.email}`, label: 'Email', icon: Mail, external: false });
  if (profile.phone) links.push({ href: formatPhoneHref(profile.phone), label: 'Phone', icon: Phone, external: false });

  if (links.length === 0) return null;

  return (
    <div className={className}>
      {links.map(({ href, label, icon: Icon, external }) => (
        <a
          key={label}
          href={href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
        >
          <Icon className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          {label}
        </a>
      ))}
    </div>
  );
}
