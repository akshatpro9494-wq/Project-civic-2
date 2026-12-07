import { useCallback, useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

/**
 * Attaches frame-synchronized local pointer lighting via CSS custom properties
 * without triggering React re-renders on pointer movement.
 */
export function usePointerGlow<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T | null>(null);
  const rafRef = useRef<number | null>(null);
  const latestCoords = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<T>) => {
      if (!enabled || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      latestCoords.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };

      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (!ref.current || !latestCoords.current) return;
        ref.current.style.setProperty('--pointer-x', `${latestCoords.current.x}px`);
        ref.current.style.setProperty('--pointer-y', `${latestCoords.current.y}px`);
        ref.current.style.setProperty('--pointer-active', '1');
      });
    },
    [enabled],
  );

  const handlePointerLeave = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ref.current) {
      ref.current.style.setProperty('--pointer-active', '0');
    }
  }, []);

  return {
    ref,
    pointerHandlers: enabled
      ? {
          onPointerMove: handlePointerMove,
          onPointerLeave: handlePointerLeave,
        }
      : {},
  };
}
