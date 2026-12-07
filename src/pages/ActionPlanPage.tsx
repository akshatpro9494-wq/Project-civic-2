import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, ExternalLink, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert, EmptyState, SkeletonList } from '@/components/feedback';
import { GlassButton, GlassToolbar } from '@/components/glass';
import { RevealBlock, RevealItem, RevealStagger } from '@/components/motion/EditorialReveal';
import { Button, SectionHeading, StatusBadge } from '@/components/ui';
import { downloadSolutionReportHtml, printSolutionReport } from '@/lib/reportExport';
import { useAuth, usePreferences } from '@/providers';
import { firestoreReportRepository, firestoreResourceRepository } from '@/services';
import type { CitizenReport, VerifiedResource } from '@/types';

export function ActionPlanPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const [searchParams] = useSearchParams();
  const reportId = searchParams.get('reportId');

  const [report, setReport] = useState<CitizenReport | null>(null);
  const [resources, setResources] = useState<VerifiedResource[]>([]);
  const [loading, setLoading] = useState(Boolean(reportId));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!reportId || !user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const loaded = await firestoreReportRepository.getReport(user.uid, reportId);
        if (!active) return;
        setReport(loaded);
        if (loaded?.verifiedResourceIds.length) {
          const res = await firestoreResourceRepository.resolveResourcesByIds(
            loaded.verifiedResourceIds,
          );
          if (active) setResources(res);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load action plan.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [reportId, user]);

  if (loading) {
    return (
      <div className="cf-container py-10 sm:py-14 max-w-3xl">
        <SkeletonList count={2} label={t('common.loading')} />
      </div>
    );
  }

  return (
    <div className="cf-container py-10 sm:py-14 max-w-3xl space-y-8">
      <SectionHeading
        eyebrow={t('assistant.stepsHeading')}
        title={t('routes.actionPlan.title')}
        description={t('routes.actionPlan.description')}
      />

      {errorMsg && <Alert tone="emergency" title={errorMsg} />}

      {!report ? (
        <EmptyState
          title={t('actionPlan.emptyTitle')}
          description={t('actionPlan.emptyDesc')}
          action={
            <div className="flex flex-wrap gap-3">
              <Link to={ROUTES.ASSISTANT} className="no-underline">
                <Button>{t('nav.assistant')}</Button>
              </Link>
              <Link to={ROUTES.MY_REPORTS} className="no-underline">
                <Button variant="outline">{t('nav.myReports')}</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-5">
          <GlassToolbar ariaLabel={t('routes.actionPlan.title')}>
            <GlassButton
              size="sm"
              onClick={() =>
                printSolutionReport({
                  title: report.title,
                  problemSummary: report.problemSummary,
                  category: report.category,
                  urgency: report.urgency,
                  actionSteps: report.actionSteps,
                  resources,
                  language: preferences.locale === 'hi' ? 'hi' : 'en',
                })
              }
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              {t('export.printPdf')}
            </GlassButton>
            <GlassButton
              size="sm"
              onClick={() =>
                downloadSolutionReportHtml({
                  title: report.title,
                  problemSummary: report.problemSummary,
                  category: report.category,
                  urgency: report.urgency,
                  actionSteps: report.actionSteps,
                  resources,
                  language: preferences.locale === 'hi' ? 'hi' : 'en',
                })
              }
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {t('export.downloadHtml')}
            </GlassButton>
          </GlassToolbar>

          <RevealBlock className="cf-surface-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="info">{t(`categories.${report.category}`)}</StatusBadge>
              <StatusBadge tone={report.urgency === 'emergency' ? 'emergency' : 'neutral'}>
                {t(`urgency.${report.urgency}`)}
              </StatusBadge>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-semibold tracking-tight text-[var(--cf-text-primary)]">
                {report.title}
              </h2>
              <p className="text-sm sm:text-base text-[var(--cf-text-secondary)] leading-relaxed">
                {report.problemSummary}
              </p>
            </div>

            {report.actionSteps.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                  {t('assistant.stepsHeading')}
                </h3>
                <RevealStagger>
                  <ol className="divide-y divide-[var(--cf-border-subtle)] rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-canvas)] list-none m-0 p-0 overflow-hidden">
                    {report.actionSteps.map((step) => (
                      <li key={step.stepNumber} className="p-4">
                        <RevealItem className="flex items-start gap-3.5">
                          <span className="cf-tabular-nums text-xs font-semibold text-[var(--cf-color-accent)] pt-0.5 shrink-0">
                            0{step.stepNumber}
                          </span>
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
                              {step.title}
                            </p>
                            <p className="text-xs sm:text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                              {step.summary}
                            </p>
                          </div>
                        </RevealItem>
                      </li>
                    ))}
                  </ol>
                </RevealStagger>
              </div>
            )}

            {resources.length > 0 && (
              <div className="space-y-2.5 pt-4 border-t border-[var(--cf-border-subtle)]">
                <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                  {t('assistant.verifiedResourcesHeading')}
                </h3>
                <ul className="space-y-2 list-none m-0 p-0">
                  {resources.map((r) => (
                    <li key={r.id} className="text-sm text-[var(--cf-text-primary)]">
                      <span className="font-medium">{r.name}</span>{' '}
                      {r.helplineNumber ? (
                        <span className="cf-tabular-nums text-[var(--cf-text-secondary)]">
                          ({r.helplineNumber}){' '}
                        </span>
                      ) : null}
                      <a
                        href={r.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[var(--cf-color-accent)] inline-flex items-center gap-1 hover:underline"
                      >
                        {r.officialUrl}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </RevealBlock>
        </div>
      )}
    </div>
  );
}
