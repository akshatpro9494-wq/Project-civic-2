import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import i18n from '@/locales/i18n';
import {
  DEFAULT_USER_PREFERENCES,
  UserPreferencesSchema,
  type AppLocale,
  type MaterialQuality,
  type ThemePreference,
  type UserPreferences,
} from '@/schemas';

const STORAGE_KEY = 'civic.user_preferences.v1';

interface PreferencesContextValue {
  preferences: UserPreferences;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemePreference) => void;
  setMaterialQuality: (quality: MaterialQuality) => void;
  setReducedMotion: (enabled: boolean) => void;
  setReducedTransparency: (enabled: boolean) => void;
  setLocale: (locale: AppLocale) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function loadStoredPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PREFERENCES;
    const parsed = UserPreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_USER_PREFERENCES;
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(loadStoredPreferences);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    preferences.theme === 'system' ? systemTheme : preferences.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.setAttribute('data-material-quality', preferences.materialQuality);
    root.setAttribute('data-reduced-motion', String(preferences.reducedMotion));
    root.setAttribute('data-reduced-transparency', String(preferences.reducedTransparency));
    root.setAttribute('lang', preferences.locale);
  }, [resolvedTheme, preferences]);

  useEffect(() => {
    if (i18n.language !== preferences.locale) {
      void i18n.changeLanguage(preferences.locale);
    }
  }, [preferences.locale]);

  const updatePreferences = useCallback((updater: (prev: UserPreferences) => UserPreferences) => {
    setPreferences((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota / private mode failures
      }
      return next;
    });
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      resolvedTheme,
      setTheme: (theme) => updatePreferences((p) => ({ ...p, theme })),
      setMaterialQuality: (materialQuality) =>
        updatePreferences((p) => ({ ...p, materialQuality })),
      setReducedMotion: (reducedMotion) => updatePreferences((p) => ({ ...p, reducedMotion })),
      setReducedTransparency: (reducedTransparency) =>
        updatePreferences((p) => ({ ...p, reducedTransparency })),
      setLocale: (locale) => updatePreferences((p) => ({ ...p, locale })),
      resetPreferences: () => updatePreferences(() => DEFAULT_USER_PREFERENCES),
    }),
    [preferences, resolvedTheme, updatePreferences],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
