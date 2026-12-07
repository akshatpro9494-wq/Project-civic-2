import { NavLink } from 'react-router-dom';
import { BookOpen, FolderKanban, Home, MessageSquare, Puzzle } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { GlassNavigation } from '@/components/glass';
import { cn } from '@/utils/cn';

const MOBILE_ITEMS = [
  { to: ROUTES.HOME, key: 'nav.home', Icon: Home, end: true },
  { to: ROUTES.ASSISTANT, key: 'nav.assistant', Icon: MessageSquare, end: false },
  { to: ROUTES.RESOURCES, key: 'nav.resources', Icon: BookOpen, end: false },
  { to: ROUTES.EXTENSIONS, key: 'nav.extensions', Icon: Puzzle, end: false },
  { to: ROUTES.MY_REPORTS, key: 'nav.myReports', Icon: FolderKanban, end: false },
] as const;

export function MobileNav() {
  const { t } = useTranslation();

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-2.5 pointer-events-none">
      <div className="pointer-events-auto max-w-lg mx-auto">
        <GlassNavigation ariaLabel={t('nav.mobileNavLabel')} className="px-1.5 py-1">
          <ul className="grid grid-cols-5 gap-1 list-none m-0 p-0">
            {MOBILE_ITEMS.map(({ to, key, Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'relative flex flex-col items-center justify-center gap-0.5 min-h-11 rounded-[var(--cf-radius-pill)] px-1 py-1 text-[10px] sm:text-[11px] font-medium no-underline transition-colors',
                      isActive
                        ? 'text-[var(--cf-text-primary)]'
                        : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="cf-mobile-nav-active"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 34,
                            mass: 0.8,
                          }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[var(--cf-radius-pill)] bg-[var(--cf-glass-indicator-bg)] shadow-[var(--cf-glass-indicator-shadow)] border border-[var(--cf-border-subtle)]"
                        />
                      )}
                      <Icon
                        className={cn(
                          'relative z-10 h-4 w-4 shrink-0',
                          isActive && 'text-[var(--cf-color-accent)]',
                        )}
                        aria-hidden="true"
                      />
                      <span className="relative z-10 truncate max-w-full">{t(key)}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </GlassNavigation>
      </div>
    </div>
  );
}
