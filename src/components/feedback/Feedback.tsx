import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, Loader2, ShieldAlert } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface AlertProps {
  tone?: 'info' | 'success' | 'warning' | 'emergency';
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

const ALERT_STYLES: Record<NonNullable<AlertProps['tone']>, string> = {
  info: 'border-[var(--cf-status-info)]/30 bg-[var(--cf-status-info-bg)] text-[var(--cf-text-primary)]',
  success:
    'border-[var(--cf-status-success)]/30 bg-[var(--cf-status-success-bg)] text-[var(--cf-text-primary)]',
  warning:
    'border-[var(--cf-status-warning)]/30 bg-[var(--cf-status-warning-bg)] text-[var(--cf-text-primary)]',
  emergency:
    'border-[var(--cf-status-emergency)]/45 bg-[var(--cf-status-emergency-bg)] text-[var(--cf-text-primary)]',
};

const ALERT_ICON_COLORS: Record<NonNullable<AlertProps['tone']>, string> = {
  info: 'text-[var(--cf-status-info)]',
  success: 'text-[var(--cf-status-success)]',
  warning: 'text-[var(--cf-status-warning)]',
  emergency: 'text-[var(--cf-status-emergency)]',
};

/**
 * Solid-surface alert banner (never translucent glass, per Civic Fluid material placement rules).
 * Emergency alerts always appear instantaneously without entrance animation delay.
 */
export function Alert({ tone = 'info', title, description, action, className }: AlertProps) {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertCircle
        : tone === 'emergency'
          ? ShieldAlert
          : Info;

  const content = (
    <div
      role={tone === 'emergency' || tone === 'warning' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col sm:flex-row sm:items-start gap-3 rounded-[var(--cf-radius-lg)] border p-4',
        ALERT_STYLES[tone],
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn('h-5 w-5 shrink-0 mt-0.5', ALERT_ICON_COLORS[tone])}
      />
      <div className="flex-1 space-y-1">
        <p className="text-sm font-semibold">{title}</p>
        {description && (
          <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );

  if (tone === 'emergency') {
    return content;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
    >
      {content}
    </motion.div>
  );
}

export function LoadingSpinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 text-sm text-[var(--cf-text-secondary)]"
    >
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function TypingIndicator({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-3 rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-canvas)] px-4 py-3 text-xs text-[var(--cf-text-secondary)]"
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
            transition={{
              duration: 1.05,
              repeat: Infinity,
              delay: dot * 0.16,
              ease: 'easeInOut',
            }}
            className="h-1.5 w-1.5 rounded-full bg-[var(--cf-color-accent)]"
          />
        ))}
      </span>
      <span>{label}</span>
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'cf-surface-card p-6 space-y-3 animate-pulse',
        className,
      )}
    >
      <div className="h-3.5 w-24 rounded-full bg-[var(--cf-bg-surface-muted)]" />
      <div className="h-5 w-2/3 rounded-md bg-[var(--cf-bg-surface-muted)]" />
      <div className="space-y-2 pt-1">
        <div className="h-3.5 w-full rounded-md bg-[var(--cf-bg-surface-muted)]" />
        <div className="h-3.5 w-5/6 rounded-md bg-[var(--cf-bg-surface-muted)]" />
      </div>
    </div>
  );
}

export function SkeletonList({
  count = 3,
  columns = 1,
  label = 'Loading',
}: {
  count?: number;
  columns?: 1 | 2;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="cf-sr-only">{label}</span>
      <div
        className={cn(
          'grid gap-4',
          columns === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1',
        )}
      >
        {Array.from({ length: count }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'cf-surface-card flex flex-col items-center justify-center text-center p-8 sm:p-10 gap-3',
        className,
      )}
    >
      {icon && <div className="text-[var(--cf-text-secondary)]">{icon}</div>}
      <h3 className="text-lg font-semibold text-[var(--cf-text-primary)]">{title}</h3>
      <p className="max-w-md text-sm text-[var(--cf-text-secondary)] leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({ title, description, action, className }: ErrorStateProps) {
  return (
    <Alert
      tone="emergency"
      title={title}
      description={description}
      action={action}
      className={className}
    />
  );
}
