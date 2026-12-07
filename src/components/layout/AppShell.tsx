import type { ReactNode } from 'react';
import { DesktopNav } from './DesktopNav';
import { Footer } from './Footer';
import { MobileNav } from './MobileNav';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh flex flex-col bg-[var(--cf-bg-canvas)] text-[var(--cf-text-primary)]">
      {/* Subtle ambient top studio sheen over canvas (hidden cleanly in Essential / Reduced Transparency via CSS tokens) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] -z-0 opacity-70"
        style={{
          background:
            'radial-gradient(68% 58% at 50% 0%, var(--cf-color-accent-subtle) 0%, transparent 100%)',
        }}
      />

      <a
        href="#main-content"
        className="cf-sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[var(--cf-radius-pill)] focus:bg-[var(--cf-color-accent)] focus:text-[var(--cf-color-on-accent)]"
      >
        Skip to content
      </a>
      <DesktopNav />
      <main id="main-content" className="relative z-10 flex-1">
        {children}
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}
