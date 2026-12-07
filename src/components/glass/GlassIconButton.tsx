import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { usePointerGlow } from './usePointerGlow';

export interface GlassIconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  label: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<GlassIconButtonProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-12 w-12',
};

/**
 * Circular Liquid Glass icon button with mandatory accessible aria-label.
 */
export function GlassIconButton({
  children,
  label,
  className,
  size = 'md',
  type = 'button',
  disabled,
  onPointerMove,
  onPointerLeave,
  ...props
}: GlassIconButtonProps) {
  const { ref, pointerHandlers } = usePointerGlow<HTMLButtonElement>(!disabled);

  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={cn(
        'cf-glass cf-glass-interactive cf-glass-pressable inline-flex items-center justify-center rounded-full text-[var(--cf-text-primary)] cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        SIZE_CLASSES[size],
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
      <span className="relative z-10 inline-flex items-center justify-center">{children}</span>
    </button>
  );
}
