import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--cf-color-accent)] text-[var(--cf-color-on-accent)] hover:bg-[var(--cf-color-accent-hover)] border border-transparent',
  secondary:
    'bg-[var(--cf-color-primary)] text-[var(--cf-color-on-primary)] hover:opacity-90 border border-transparent',
  outline:
    'bg-[var(--cf-bg-surface)] text-[var(--cf-text-primary)] border border-[var(--cf-border-default)] hover:bg-[var(--cf-bg-hover)]',
  ghost:
    'bg-transparent text-[var(--cf-text-primary)] border border-transparent hover:bg-[var(--cf-bg-hover)]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-9 px-3.5 text-sm',
  md: 'min-h-11 px-5 text-sm',
  lg: 'min-h-12 px-6 text-base',
};

export function Button({
  children,
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[var(--cf-radius-pill)] font-medium',
        'transition-all duration-[var(--cf-duration-fast)] ease-[var(--cf-ease-standard)]',
        'active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
