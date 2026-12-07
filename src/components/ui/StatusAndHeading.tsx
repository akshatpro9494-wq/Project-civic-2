import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface StatusBadgeProps {
  children: ReactNode;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'emergency';
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
  neutral: 'bg-[var(--cf-bg-surface-muted)] text-[var(--cf-text-secondary)] border-[var(--cf-border-subtle)]',
  info: 'bg-[var(--cf-status-info-bg)] text-[var(--cf-status-info)] border-[var(--cf-status-info)]/20',
  success: 'bg-[var(--cf-status-success-bg)] text-[var(--cf-status-success)] border-[var(--cf-status-success)]/20',
  warning: 'bg-[var(--cf-status-warning-bg)] text-[var(--cf-status-warning)] border-[var(--cf-status-warning)]/25',
  emergency: 'bg-[var(--cf-status-emergency-bg)] text-[var(--cf-status-emergency)] border-[var(--cf-status-emergency)]/25',
};

export function StatusBadge({ children, tone = 'neutral', className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--cf-radius-pill)] border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  className?: string;
  as?: 'h1' | 'h2';
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
  as: Tag = 'h1',
}: SectionHeadingProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--cf-color-accent)]">
          {eyebrow}
        </p>
      )}
      <Tag className="text-[var(--cf-text-3xl)] font-semibold tracking-tight text-[var(--cf-text-primary)] leading-[var(--cf-leading-snug)]">
        {title}
      </Tag>
      {description && (
        <p className="max-w-2xl text-sm sm:text-base text-[var(--cf-text-secondary)] leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
