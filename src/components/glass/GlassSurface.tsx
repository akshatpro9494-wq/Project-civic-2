import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { usePointerGlow } from './usePointerGlow';

export interface GlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'default' | 'subtle' | 'strong';
  interactive?: boolean;
  pressable?: boolean;
}

/**
 * Base Active Liquid Glass surface container.
 * Uses CSS backdrop-filter with automatic opaque fallback in Essential mode
 * or when reduced-transparency is active.
 */
export function GlassSurface({
  children,
  className,
  variant = 'default',
  interactive = false,
  pressable = false,
  onPointerMove,
  onPointerLeave,
  ...props
}: GlassSurfaceProps) {
  const { ref, pointerHandlers } = usePointerGlow<HTMLDivElement>(interactive);

  return (
    <div
      ref={ref}
      className={cn(
        'cf-glass',
        variant === 'subtle' && 'cf-glass--subtle',
        variant === 'strong' && 'cf-glass--strong',
        interactive && 'cf-glass-interactive',
        pressable && 'cf-glass-pressable',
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
      {children}
    </div>
  );
}
