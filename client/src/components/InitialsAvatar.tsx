import { useState } from 'react';
import { cx, initialsFromName } from '../lib/format';

const SIZE_CLASSES = {
  sm: 'h-10 w-10 text-sm',
  md: 'h-16 w-16 text-xl',
  lg: 'h-24 w-24 text-3xl',
  xl: 'h-48 w-48 text-6xl sm:h-56 sm:w-56 sm:text-7xl',
} as const;

interface InitialsAvatarProps {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}

/**
 * Monogram placeholder used when no profile photo has been uploaded. It never
 * falls back to stock photography — only the person's own initials or image.
 */
export function InitialsAvatar({ name, src, size = 'md', className }: InitialsAvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const initials = initialsFromName(name);

  return (
    <div
      className={cx(
        'relative flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-cyan-400/25 via-navy-800 to-blue-600/40 ring-2 ring-cyan-300/30',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={`Portrait of ${name}`}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-gradient font-display font-bold tracking-tight" aria-hidden="true">
          {initials}
        </span>
      )}
      {!showImage && <span className="sr-only">Profile photo placeholder for {name}</span>}
    </div>
  );
}
