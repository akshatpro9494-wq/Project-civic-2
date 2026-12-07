import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { EDITORIAL_MEDIA } from '@/assets/editorialMedia';
import { Alert } from '@/components/feedback';
import { GlassButton } from '@/components/glass';
import {
  EditorialImage,
  PreparationProgress,
  RevealBlock,
  RevealItem,
  RevealStagger,
} from '@/components/motion/EditorialReveal';
import { SectionHeading } from '@/components/ui';

export function InfoPage({ mode }: { mode: 'howItWorks' | 'privacy' }) {
  const { t } = useTranslation();

  if (mode === 'howItWorks') {
    return (
      <div className="cf-container py-10 sm:py-14 max-w-5xl space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <SectionHeading
              eyebrow={t('nav.howItWorks')}
              title={t('routes.howItWorks.title')}
              description={t('routes.howItWorks.description')}
            />
            <PreparationProgress
              ariaLabel={t('home.progress.label')}
              activeIndex={2}
              steps={[
                { id: 'describe', label: t('home.progress.stepDescribe') },
                { id: 'review', label: t('home.progress.stepAnalyze') },
                { id: 'handoff', label: t('home.progress.stepHandoff') },
              ]}
            />
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to={ROUTES.ASSISTANT} className="no-underline">
                <GlassButton variant="accent">
                  {t('nav.assistant')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </GlassButton>
              </Link>
              <Link to={ROUTES.REPORT} className="no-underline">
                <GlassButton>{t('manualReport.openManualForm')}</GlassButton>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <EditorialImage
              src={EDITORIAL_MEDIA.digitalServices.src}
              alt={t('home.bridge.imageAlt')}
              width={EDITORIAL_MEDIA.digitalServices.width}
              height={EDITORIAL_MEDIA.digitalServices.height}
              caption={t('home.bridge.imageCaption')}
              aspectClassName="aspect-[4/3]"
            />
          </div>
        </div>

        <RevealStagger className="cf-surface-card divide-y divide-[var(--cf-border-subtle)] overflow-hidden">
          {[1, 2, 3, 4].map((step) => (
            <RevealItem key={step} className="p-6 flex items-start gap-4">
              <span className="cf-tabular-nums text-xs font-semibold text-[var(--cf-color-accent)] pt-1 shrink-0">
                0{step}
              </span>
              <div className="space-y-1">
                <h2 className="text-base font-semibold tracking-tight text-[var(--cf-text-primary)]">
                  {t(`info.howItWorks.step${step}Title`)}
                </h2>
                <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                  {t(`info.howItWorks.step${step}Desc`)}
                </p>
              </div>
            </RevealItem>
          ))}
        </RevealStagger>
      </div>
    );
  }

  return (
    <div className="cf-container py-10 sm:py-14 max-w-3xl space-y-8">
      <SectionHeading
        eyebrow={t('nav.privacy')}
        title={t('routes.privacy.title')}
        description={t('routes.privacy.description')}
      />
      <Alert
        tone="info"
        title={t('assistant.aiNoticeTitle')}
        description={t('info.privacy.aiBoundaryDesc')}
      />
      <RevealBlock>
        <div className="cf-surface-card divide-y divide-[var(--cf-border-subtle)] overflow-hidden">
          {['point1', 'point2', 'point3'].map((key, index) => (
            <div key={key} className="p-6 flex items-start gap-4">
              <span className="cf-tabular-nums text-xs font-semibold text-[var(--cf-color-accent)] pt-0.5 shrink-0">
                0{index + 1}
              </span>
              <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                {t(`info.privacy.${key}`)}
              </p>
            </div>
          ))}
        </div>
      </RevealBlock>
      <div className="flex flex-wrap gap-3">
        <Link to={ROUTES.SIGN_IN} className="no-underline">
          <GlassButton>{t('info.privacy.manageAccount')}</GlassButton>
        </Link>
      </div>
    </div>
  );
}
