import { useId, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/utils/cn';
import { GlassSurface } from './GlassSurface';

export interface GlassComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  placeholder: string;
  submitLabel: string;
  inputLabel: string;
  disabled?: boolean;
  leadingSlot?: ReactNode;
  trailingSlot?: ReactNode;
  className?: string;
  rows?: number;
}

/**
 * Liquid Glass problem/message composer for the Homepage hero and Assistant view.
 */
export function GlassComposer({
  value,
  onChange,
  onSubmit,
  placeholder,
  submitLabel,
  inputLabel,
  disabled = false,
  leadingSlot,
  trailingSlot,
  className,
  rows = 3,
}: GlassComposerProps) {
  const inputId = useId();
  const canSubmit = !disabled && value.trim().length > 0;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && canSubmit) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <form onSubmit={onSubmit} className={cn('w-full', className)}>
      <GlassSurface
        variant="strong"
        interactive
        className="flex flex-col gap-3 rounded-[var(--cf-radius-xl)] p-3.5 sm:p-4 focus-within:ring-2 focus-within:ring-[var(--cf-focus-ring-color)]/30 transition-shadow"
      >
        <div className="relative z-10 flex flex-col gap-3">
          <label htmlFor={inputId} className="cf-sr-only">
            {inputLabel}
          </label>
          <textarea
            id={inputId}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              'w-full resize-none bg-transparent text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-tertiary)]',
              'text-base leading-relaxed focus:outline-none',
            )}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--cf-border-subtle)]">
            <div className="flex items-center gap-2">{leadingSlot}</div>
            <div className="flex items-center gap-2">
              {trailingSlot}
              <button
                type="submit"
                disabled={!canSubmit}
                className={cn(
                  'inline-flex items-center justify-center gap-2 min-h-10 px-5 rounded-[var(--cf-radius-pill)] text-sm font-medium cursor-pointer whitespace-nowrap',
                  'bg-[var(--cf-color-accent)] text-[var(--cf-color-on-accent)] shadow-[var(--cf-shadow-sm)]',
                  'hover:bg-[var(--cf-color-accent-hover)] active:scale-[0.975]',
                  'transition-all duration-[var(--cf-duration-fast)] ease-[var(--cf-ease-spring)]',
                  'disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100',
                )}
              >
                <span>{submitLabel}</span>
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </GlassSurface>
    </form>
  );
}
