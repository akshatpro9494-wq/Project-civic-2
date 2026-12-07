import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert } from '@/components/feedback';
import { GlassButton } from '@/components/glass';
import { SectionHeading, StatusBadge } from '@/components/ui';

export interface PendingRoutePageProps {
  routeKey:
    | 'report'
    | 'reportReview'
    | 'actionPlan'
    | 'resources'
    | 'community'
    | 'myReports'
    | 'howItWorks'
    | 'signin'
    | 'privacy'
    | 'admin'
    | 'notFound';
  restricted?: boolean;
}

export function PendingRoutePage({ routeKey, restricted = false }: PendingRoutePageProps) {
  const { t } = useTranslation();

  return (
    <div className="cf-container py-12 sm:py-16 max-w-3xl space-y-6">
      {restricted && (
        <div className="flex items-center gap-2">
          <StatusBadge tone="emergency">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {t('pending.badge')}
          </StatusBadge>
        </div>
      )}

      <SectionHeading
        title={t(`routes.${routeKey}.title`)}
        description={t(`routes.${routeKey}.description`)}
      />

      {routeKey !== 'notFound' && (
        <Alert
          tone={restricted ? 'emergency' : 'info'}
          title={t('pending.badge')}
          description={t('pending.integrationNote')}
        />
      )}

      <div>
        <Link to={ROUTES.HOME} className="no-underline">
          <GlassButton variant="accent">{t('pending.backHome')}</GlassButton>
        </Link>
      </div>
    </div>
  );
}
