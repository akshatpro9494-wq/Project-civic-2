import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}

/**
 * Accessible modal dialog built on the native HTML <dialog> element with smooth entrance transition.
 */
export function Dialog({ open, onClose, title, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="cf-dialog-title"
      className={cn(
        'm-auto max-w-lg w-[calc(100%-2rem)] rounded-[var(--cf-radius-xl)] border border-[var(--cf-border-default)]',
        'bg-[var(--cf-bg-surface)] p-0 text-[var(--cf-text-primary)] shadow-[var(--cf-shadow-lg)]',
        'backdrop:bg-black/45 backdrop:backdrop-blur-xs',
        className,
      )}
    >
      {open && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="p-6"
        >
          <div className="flex items-start justify-between gap-4 mb-4">
            <h2 id="cf-dialog-title" className="text-lg font-semibold tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {children}
        </motion.div>
      )}
    </dialog>
  );
}
