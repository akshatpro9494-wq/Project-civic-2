import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] mt-20 pb-24 lg:pb-10">
      <div className="cf-container py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-lg font-bold tracking-tight text-[var(--cf-text-primary)]">
              {t('brand.name')}
            </p>
            <p className="text-xs sm:text-sm text-[var(--cf-text-secondary)] max-w-xl leading-relaxed">
              {t('brand.disclaimer')}
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium"
          >
            <Link
              to={ROUTES.HOW_IT_WORKS}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline transition-colors"
            >
              {t('nav.howItWorks')}
            </Link>
            <Link
              to={ROUTES.REPORT}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline transition-colors"
            >
              {t('nav.report')}
            </Link>
            <Link
              to={ROUTES.COMMUNITY}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline transition-colors"
            >
              {t('nav.community')}
            </Link>
            <Link
              to={ROUTES.EXTENSIONS}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline transition-colors"
            >
              {t('nav.extensions')}
            </Link>
            <Link
              to={ROUTES.PRIVACY}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline transition-colors"
            >
              {t('nav.privacy')}
            </Link>
            <Link
              to={ROUTES.SETTINGS}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline transition-colors"
            >
              {t('nav.settings')}
            </Link>
            <Link
              to={ROUTES.SIGN_IN}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] no-underline transition-colors"
            >
              {t('nav.signIn')}
            </Link>
          </nav>
        </div>

        <div className="pt-4 border-t border-[var(--cf-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--cf-text-tertiary)]">
          <p>{t('footer.copyright')}</p>
          <p>{t('brand.tagline')}</p>
        </div>
      </div>
    </footer>
  );
}
