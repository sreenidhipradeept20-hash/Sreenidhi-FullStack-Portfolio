import type { ReactNode } from 'react';
import { cx } from '../lib/format';

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function FormField({ id, label, error, hint, required, className, children }: FormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label-base">
        {label}
        {required && (
          <span className="ml-1 text-cyan-300" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-300" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function inputClass(hasError?: boolean): string {
  return cx('input-base', hasError && 'input-error');
}

interface CheckboxFieldProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
  disabled?: boolean;
}

export function CheckboxField({ id, label, checked, onChange, hint, disabled }: CheckboxFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-200">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
          className="h-4 w-4 cursor-pointer rounded border-white/20 bg-navy-950 text-cyan-400 accent-cyan-400 focus:ring-cyan-400"
        />
        {label}
      </label>
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cx('max-w-2xl', className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      {eyebrow && <div className="mt-2 h-px w-14 bg-gradient-to-r from-cyan-400 to-transparent" aria-hidden="true" />}
      <h2 className="mt-3 text-2xl font-bold sm:text-3xl">{title}</h2>
      {description && <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">{description}</p>}
    </div>
  );
}
