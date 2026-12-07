import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { usePointerGlow } from './usePointerGlow';

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'default' | 'primary' | 'accent';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<GlassButtonProps['size']>, string> = {
  sm: 'min-h-9 px-3.5 text-sm rounded-[var(--cf-radius-pill)]',
  md: 'min-h-11 px-5 text-sm font-medium rounded-[var(--cf-radius-pill)]',
  lg: 'min-h-12 px-6 text-base font-medium rounded-[var(--cf-radius-pill)]',
};

/**
 * Interactive Liquid Glass pill button with pointer-responsive lighting
 * and accessible focus/disabled states.
 */
export function GlassButton({
  children,
  className,
  variant = 'default',
  size = 'md',
  type = 'button',
  disabled,
  onPointerMove,
  onPointerLeave,
  ...props
}: GlassButtonProps) {
  const { ref, pointerHandlers } = usePointerGlow<HTMLButtonElement>(!disabled);

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={cn(
        'cf-glass cf-glass-interactive cf-glass-pressable inline-flex items-center justify-center gap-2 select-none cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        SIZE_CLASSES[size],
        variant === 'default' && 'text-[var(--cf-text-primary)]',
        variant === 'primary' &&
          'bg-[var(--cf-color-primary)]! text-[var(--cf-color-on-primary)]! border-transparent!',
        variant === 'accent' &&
          'bg-[var(--cf-color-accent)]! text-[var(--cf-color-on-accent)]! border-transparent! hover:bg-[var(--cf-color-accent-hover)]!',
        className,
      )}
      onPointerMove={(e) => {
        pointerHandlers.onPointerMove?.(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        pointerHandlers.onPointerLeave?.();
        onPointerLeave?.(e);
      }}
      {...props}
    >
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
