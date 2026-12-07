import { useRef, useState, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Check, ImageOff } from 'lucide-react';
import { usePreferences } from '@/providers';
import { cn } from '@/utils/cn';

function useSafeMotionMode() {
  const { preferences } = usePreferences();
  const hasIO = typeof IntersectionObserver !== 'undefined';
  return {
    quality: preferences.materialQuality,
    reduced: preferences.reducedMotion || preferences.materialQuality === 'essential' || !hasIO,
    allowParallax:
      !preferences.reducedMotion && preferences.materialQuality === 'enhanced' && hasIO,
  };
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function RouteTransition({
  routeKey,
  children,
}: {
  routeKey: string;
  children: ReactNode;
}) {
  const { reduced } = useSafeMotionMode();

  if (reduced) {
    return <>{children}</>;
  }

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
    >
      {children}
    </motion.div>
  );
}

export function RevealBlock({
  children,
  className,
  delay = 0,
  y = 14,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const { reduced, quality } = useSafeMotionMode();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: quality === 'enhanced' ? y : Math.min(y, 8) }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: quality === 'enhanced' ? 0.42 : 0.26,
        delay,
        ease: EASE_EDITORIAL,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealStagger({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { reduced, quality } = useSafeMotionMode();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: quality === 'enhanced' ? 0.07 : 0.04,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { reduced } = useSafeMotionMode();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.34, ease: EASE_EDITORIAL },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface EditorialImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  parallax?: boolean;
  hoverZoom?: boolean;
  caption?: string;
  className?: string;
  aspectClassName?: string;
}

/**
 * Editorial image container with subtle scroll parallax (Enhanced mode only),
 * adaptive Light/Dark tone balance, and resilient fallback frame.
 */
export function EditorialImage({
  src,
  alt,
  width,
  height,
  priority = false,
  parallax = false,
  hoverZoom = true,
  caption,
  className,
  aspectClassName = 'aspect-[16/9]',
}: EditorialImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const { allowParallax, reduced } = useSafeMotionMode();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ['-4%', '4%']);

  return (
    <figure className={cn('m-0 space-y-2', className)}>
      <div
        ref={containerRef}
        className={cn(
          'group relative overflow-hidden rounded-[var(--cf-radius-xl)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface-muted)]',
          aspectClassName,
        )}
      >
        {failed ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-[var(--cf-text-tertiary)] bg-[var(--cf-bg-surface-muted)]">
            <ImageOff className="h-6 w-6" aria-hidden="true" />
            <span className="text-xs max-w-xs">{alt}</span>
          </div>
        ) : (
          <motion.img
            src={src}
            alt={alt}
            width={width}
            height={height}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            style={parallax && allowParallax ? { y: parallaxY, scale: 1.08 } : undefined}
            className={cn(
              'h-full w-full object-cover will-change-transform',
              'dark:brightness-[0.88] dark:contrast-[1.04]',
              !reduced &&
                hoverZoom &&
                'transition-transform duration-500 ease-[var(--cf-ease-standard)] group-hover:scale-[1.025]',
            )}
          />
        )}
        {/* Subtle adaptive optical edge sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5 dark:ring-white/10 rounded-[var(--cf-radius-xl)]"
        />
      </div>
      {caption && (
        <figcaption className="text-xs text-[var(--cf-text-tertiary)] leading-relaxed">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export interface PreparationStepItem {
  id: string;
  label: string;
}

/**
 * Animated step progress bar for grievance drafting, review, and portal handoff.
 */
export function PreparationProgress({
  steps,
  activeIndex,
  ariaLabel,
  className,
}: {
  steps: PreparationStepItem[];
  activeIndex: number;
  ariaLabel: string;
  className?: string;
}) {
  const { reduced } = useSafeMotionMode();

  return (
    <nav aria-label={ariaLabel} className={cn('w-full', className)}>
      <ol className="grid grid-cols-3 gap-2 sm:gap-3 list-none m-0 p-0">
        {steps.map((step, idx) => {
          const isCompleted = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className="space-y-1.5"
            >
              <div className="h-1.5 w-full rounded-full bg-[var(--cf-bg-surface-muted)] overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ scaleX: isCompleted || isCurrent ? 1 : 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 0.35, ease: EASE_EDITORIAL }
                  }
                  style={{ originX: 0 }}
                  className={cn(
                    'h-full w-full rounded-full',
                    isCompleted
                      ? 'bg-[var(--cf-status-success)]'
                      : isCurrent
                        ? 'bg-[var(--cf-color-accent)]'
                        : 'bg-transparent',
                  )}
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span
                  className={cn(
                    'cf-tabular-nums font-semibold inline-flex items-center gap-1',
                    isCurrent
                      ? 'text-[var(--cf-color-accent)]'
                      : isCompleted
                        ? 'text-[var(--cf-status-success)]'
                        : 'text-[var(--cf-text-tertiary)]',
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    `0${idx + 1}`
                  )}
                </span>
                <span
                  className={cn(
                    'truncate',
                    isCurrent || isCompleted
                      ? 'font-medium text-[var(--cf-text-primary)]'
                      : 'text-[var(--cf-text-tertiary)]',
                  )}
                >
                  {step.label}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
