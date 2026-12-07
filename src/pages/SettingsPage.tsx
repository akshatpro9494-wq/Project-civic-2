import { useTranslation } from 'react-i18next';
import { GlassSegmentedControl } from '@/components/glass';
import { SectionHeading } from '@/components/ui';
import { usePreferences } from '@/providers';
import type { AppLocale, MaterialQuality, ThemePreference } from '@/schemas';

export function SettingsPage() {
  const { t } = useTranslation();
  const {
    preferences,
    setTheme,
    setMaterialQuality,
    setReducedMotion,
    setReducedTransparency,
    setLocale,
  } = usePreferences();

  return (
    <div className="cf-container py-10 sm:py-14 max-w-3xl space-y-8">
      <SectionHeading
        eyebrow={t('nav.settings')}
        title={t('settings.title')}
        description={t('settings.subtitle')}
      />

      {/* Theme */}
      <section className="cf-surface-card p-6 sm:p-7 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-[var(--cf-text-primary)]">
            {t('settings.theme.title')}
          </h2>
          <p className="text-sm text-[var(--cf-text-secondary)]">
            {t('settings.theme.description')}
          </p>
        </div>

        <GlassSegmentedControl<ThemePreference>
          ariaLabel={t('settings.theme.title')}
          value={preferences.theme}
          onChange={setTheme}
          options={[
            { value: 'light', label: t('settings.theme.light') },
            { value: 'dark', label: t('settings.theme.dark') },
            { value: 'system', label: t('settings.theme.system') },
          ]}
        />
      </section>

      {/* Material Quality */}
      <section className="cf-surface-card p-6 sm:p-7 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-[var(--cf-text-primary)]">
            {t('settings.material.title')}
          </h2>
          <p className="text-sm text-[var(--cf-text-secondary)]">
            {t('settings.material.description')}
          </p>
        </div>

        <GlassSegmentedControl<MaterialQuality>
          ariaLabel={t('settings.material.title')}
          value={preferences.materialQuality}
          onChange={setMaterialQuality}
          options={[
            { value: 'enhanced', label: t('settings.material.enhanced') },
            { value: 'balanced', label: t('settings.material.balanced') },
            { value: 'essential', label: t('settings.material.essential') },
          ]}
        />

        <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
          {t(`settings.material.hints.${preferences.materialQuality}`)}
        </p>
      </section>

      {/* Accessibility Toggles */}
      <section className="cf-surface-card p-6 sm:p-7 space-y-5">
        <h2 className="text-base font-semibold tracking-tight text-[var(--cf-text-primary)]">
          {t('settings.accessibility.title')}
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <label htmlFor="toggle-reduced-motion" className="text-sm font-medium">
              {t('settings.accessibility.reducedMotion')}
            </label>
            <p className="text-xs text-[var(--cf-text-secondary)]">
              {t('settings.accessibility.reducedMotionDesc')}
            </p>
          </div>
          <button
            id="toggle-reduced-motion"
            type="button"
            role="switch"
            aria-checked={preferences.reducedMotion}
            onClick={() => setReducedMotion(!preferences.reducedMotion)}
            className={`min-h-9 min-w-16 px-3.5 rounded-[var(--cf-radius-pill)] text-xs font-medium border cursor-pointer transition-colors ${
              preferences.reducedMotion
                ? 'bg-[var(--cf-color-accent)] text-[var(--cf-color-on-accent)] border-transparent'
                : 'bg-[var(--cf-bg-surface-muted)] text-[var(--cf-text-primary)] border-[var(--cf-border-default)]'
            }`}
          >
            {preferences.reducedMotion ? t('feedback.on') : t('feedback.off')}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-[var(--cf-border-subtle)]">
          <div className="space-y-0.5">
            <label htmlFor="toggle-reduced-transparency" className="text-sm font-medium">
              {t('settings.accessibility.reducedTransparency')}
            </label>
            <p className="text-xs text-[var(--cf-text-secondary)]">
              {t('settings.accessibility.reducedTransparencyDesc')}
            </p>
          </div>
          <button
            id="toggle-reduced-transparency"
            type="button"
            role="switch"
            aria-checked={preferences.reducedTransparency}
            onClick={() => setReducedTransparency(!preferences.reducedTransparency)}
            className={`min-h-9 min-w-16 px-3.5 rounded-[var(--cf-radius-pill)] text-xs font-medium border cursor-pointer transition-colors ${
              preferences.reducedTransparency
                ? 'bg-[var(--cf-color-accent)] text-[var(--cf-color-on-accent)] border-transparent'
                : 'bg-[var(--cf-bg-surface-muted)] text-[var(--cf-text-primary)] border-[var(--cf-border-default)]'
            }`}
          >
            {preferences.reducedTransparency ? t('feedback.on') : t('feedback.off')}
          </button>
        </div>
      </section>

      {/* Language */}
      <section className="cf-surface-card p-6 sm:p-7 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-[var(--cf-text-primary)]">
            {t('settings.language.title')}
          </h2>
          <p className="text-sm text-[var(--cf-text-secondary)]">
            {t('settings.language.description')}
          </p>
        </div>

        <GlassSegmentedControl<AppLocale>
          ariaLabel={t('settings.language.title')}
          value={preferences.locale}
          onChange={setLocale}
          options={[
            { value: 'en', label: t('language.en') },
            { value: 'hi', label: t('language.hi') },
          ]}
        />
      </section>
    </div>
  );
}
