import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/utils/cn';
import { usePointerGlow } from './usePointerGlow';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
}

export interface GlassSegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * Accessible Liquid Glass segmented control with spring-based sliding selection indicator.
 */
export function GlassSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'md',
}: GlassSegmentedControlProps<T>) {
  const indicatorId = useId();
  const { ref, pointerHandlers } = usePointerGlow<HTMLDivElement>(true);

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel}
      onPointerMove={pointerHandlers.onPointerMove}
      onPointerLeave={pointerHandlers.onPointerLeave}
      className={cn(
        'cf-glass cf-glass--subtle cf-glass-interactive inline-flex items-center gap-0.5 p-1 rounded-[var(--cf-radius-pill)]',
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex items-center justify-center rounded-[var(--cf-radius-pill)] font-medium cursor-pointer select-none whitespace-nowrap',
              'transition-colors duration-[var(--cf-duration-fast)] ease-[var(--cf-ease-standard)]',
              size === 'sm' ? 'min-h-8 px-2.5 text-xs' : 'min-h-9 px-4 text-sm',
              selected
                ? 'text-[var(--cf-text-primary)]'
                : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]',
            )}
          >
            {selected && (
              <motion.span
                layoutId={`cf-seg-indicator-${indicatorId}`}
                transition={{
                  type: 'spring',
                  stiffness: 440,
                  damping: 34,
                  mass: 0.75,
                }}
                aria-hidden="true"
                className="absolute inset-0 rounded-[var(--cf-radius-pill)] bg-[var(--cf-glass-indicator-bg)] shadow-[var(--cf-glass-indicator-shadow)] border border-[var(--cf-border-subtle)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
