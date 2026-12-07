import { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Monitor, Moon, Settings, Sun, User } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { GlassIconButton, GlassNavigation, GlassSegmentedControl } from '@/components/glass';
import { useAuth, usePreferences } from '@/providers';
import type { AppLocale, ThemePreference } from '@/schemas';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: ROUTES.HOME, key: 'nav.home', end: true },
  { to: ROUTES.ASSISTANT, key: 'nav.assistant', end: false },
  { to: ROUTES.REPORT, key: 'nav.report', end: false },
  { to: ROUTES.RESOURCES, key: 'nav.resources', end: false },
  { to: ROUTES.COMMUNITY, key: 'nav.community', end: false },
  { to: ROUTES.MY_REPORTS, key: 'nav.myReports', end: false },
  { to: ROUTES.EXTENSIONS, key: 'nav.extensions', end: false },
] as const;

const THEME_CYCLE: ThemePreference[] = ['light', 'dark', 'system'];

export function DesktopNav() {
  const { t } = useTranslation();
  const { preferences, resolvedTheme, setLocale, setTheme } = usePreferences();
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let rafId: number | null = null;
    const updateScroll = () => {
      rafId = null;
      const next = window.scrollY > 18;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const cycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(preferences.theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    setTheme(next);
  };

  const ActiveThemeIcon =
    preferences.theme === 'system'
      ? Monitor
      : resolvedTheme === 'dark'
        ? Moon
        : Sun;

  return (
    <header
      data-scrolled={scrolled ? 'true' : 'false'}
      className="sticky top-0 z-40 pt-2.5 sm:pt-3 pb-2 transition-transform duration-200"
    >
      <div className="cf-container">
        <GlassNavigation ariaLabel={t('nav.primaryNavLabel')}>
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <Link
              to={ROUTES.HOME}
              className="pl-2 pr-1 text-lg font-bold tracking-tight text-[var(--cf-text-primary)] no-underline whitespace-nowrap shrink-0"
            >
              {t('brand.name')}
            </Link>

            <ul className="hidden lg:flex items-center gap-0.5 list-none m-0 p-0">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'relative inline-flex items-center min-h-9 px-3 rounded-[var(--cf-radius-pill)] text-[13px] font-medium no-underline whitespace-nowrap transition-colors',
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
                            layoutId="cf-desktop-nav-active"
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
                        <span className="relative z-10">{t(item.key)}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Desktop/Tablet 3-way Theme Switcher */}
              <div className="hidden sm:block">
                <GlassSegmentedControl<ThemePreference>
                  size="sm"
                  ariaLabel={t('settings.theme.title')}
                  value={preferences.theme}
                  onChange={setTheme}
                  options={[
                    {
                      value: 'light',
                      label: <Sun className="h-3.5 w-3.5" aria-hidden="true" />,
                      ariaLabel: `${t('settings.theme.title')}: ${t('settings.theme.light')}`,
                    },
                    {
                      value: 'dark',
                      label: <Moon className="h-3.5 w-3.5" aria-hidden="true" />,
                      ariaLabel: `${t('settings.theme.title')}: ${t('settings.theme.dark')}`,
                    },
                    {
                      value: 'system',
                      label: <Monitor className="h-3.5 w-3.5" aria-hidden="true" />,
                      ariaLabel: `${t('settings.theme.title')}: ${t('settings.theme.system')}`,
                    },
                  ]}
                />
              </div>

              {/* Mobile Compact Theme Cycle Button */}
              <GlassIconButton
                size="sm"
                label={`${t('settings.theme.title')}: ${t(`settings.theme.${preferences.theme}`)}`}
                onClick={cycleTheme}
                className="sm:hidden h-9 w-9"
              >
                <ActiveThemeIcon className="h-4 w-4" aria-hidden="true" />
              </GlassIconButton>

              <GlassSegmentedControl<AppLocale>
                size="sm"
                ariaLabel={t('language.label')}
                value={preferences.locale}
                onChange={setLocale}
                options={[
                  { value: 'en', label: 'EN', ariaLabel: t('language.en') },
                  { value: 'hi', label: 'हिं', ariaLabel: t('language.hi') },
                ]}
              />

              <NavLink
                to={ROUTES.SIGN_IN}
                aria-label={user ? user.displayName || t('nav.signIn') : t('nav.signIn')}
                title={user ? user.displayName || t('nav.signIn') : t('nav.signIn')}
                className={({ isActive }) =>
                  cn(
                    'inline-flex h-9 items-center gap-1.5 px-2.5 sm:px-3 rounded-[var(--cf-radius-pill)] text-xs font-medium transition-colors no-underline whitespace-nowrap',
                    isActive
                      ? 'bg-[var(--cf-glass-indicator-bg)] text-[var(--cf-text-primary)] shadow-[var(--cf-glass-indicator-shadow)] border border-[var(--cf-border-subtle)]'
                      : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]',
                  )
                }
              >
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline max-w-24 truncate">
                  {user ? user.displayName?.split(' ')[0] || t('auth.account') : t('nav.signIn')}
                </span>
              </NavLink>

              <NavLink
                to={ROUTES.SETTINGS}
                aria-label={t('nav.settings')}
                title={t('nav.settings')}
                className={({ isActive }) =>
                  cn(
                    'inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors no-underline shrink-0',
                    isActive
                      ? 'bg-[var(--cf-glass-indicator-bg)] text-[var(--cf-text-primary)] shadow-[var(--cf-glass-indicator-shadow)] border border-[var(--cf-border-subtle)]'
                      : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]',
                  )
                }
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
              </NavLink>
            </div>
          </div>
        </GlassNavigation>
      </div>
    </header>
  );
}
