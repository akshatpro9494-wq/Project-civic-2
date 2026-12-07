import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({ id, label, hint, error, children, className }: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-[var(--cf-text-primary)]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-[var(--cf-text-secondary)]">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--cf-status-emergency)]">
          {error}
        </p>
      )}
    </div>
  );
}

const INPUT_BASE =
  'w-full rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-tertiary)] transition-colors focus:border-[var(--cf-color-accent)] focus:outline-none disabled:opacity-60';

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(INPUT_BASE, 'min-h-11', className)} {...props} />;
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(INPUT_BASE, 'min-h-28 resize-y', className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(INPUT_BASE, 'min-h-11 cursor-pointer', className)} {...props}>
      {children}
    </select>
  );
}

export function SearchField({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative flex items-center">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--cf-text-tertiary)]"
      />
      <input type="search" className={cn(INPUT_BASE, 'min-h-11 pl-10', className)} {...props} />
    </div>
  );
}
