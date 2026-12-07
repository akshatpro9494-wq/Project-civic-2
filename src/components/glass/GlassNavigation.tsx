import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { GlassSurface } from './GlassSurface';

export interface GlassNavigationProps {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
}

/**
 * Floating Liquid Glass navigation container for desktop top bar and mobile bottom dock.
 */
export function GlassNavigation({ children, ariaLabel, className }: GlassNavigationProps) {
  return (
    <nav aria-label={ariaLabel} className="w-full">
      <GlassSurface
        variant="strong"
        interactive
        className={cn('rounded-[var(--cf-radius-pill)] px-2.5 sm:px-3 py-1.5', className)}
      >
        <div className="relative z-10 w-full">{children}</div>
      </GlassSurface>
    </nav>
  );
}

export interface GlassToolbarProps {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
}

/**
 * Liquid Glass floating toolbar for filter bars and secondary action groups.
 */
export function GlassToolbar({ children, ariaLabel, className }: GlassToolbarProps) {
  return (
    <GlassSurface
      role="toolbar"
      aria-label={ariaLabel}
      variant="default"
      interactive
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-[var(--cf-radius-xl)] px-3.5 py-3',
        className,
      )}
    >
      <div className="relative z-10 w-full flex flex-wrap items-center gap-3">{children}</div>
    </GlassSurface>
  );
}
