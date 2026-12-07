import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  label: string;
  size?: 'sm' | 'md';
}

export function IconButton({
  children,
  label,
  size = 'md',
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-full border border-[var(--cf-border-default)]',
        'bg-[var(--cf-bg-surface)] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]',
        'transition-colors duration-[var(--cf-duration-fast)] cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
