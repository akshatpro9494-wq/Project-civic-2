import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileEdit, FolderKanban, ListChecks, PlusCircle, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert, EmptyState, SkeletonList } from '@/components/feedback';
import { GlassButton } from '@/components/glass';
import { RevealItem, RevealStagger } from '@/components/motion/EditorialReveal';
import { Button, Dialog, SectionHeading, StatusBadge, TextInput } from '@/components/ui';
import { useAuth } from '@/providers';
import { firestoreReportRepository } from '@/services';
import type { CitizenReport } from '@/types';

export function MyReportsPage() {
  const { t } = useTranslation();
  const { user, authReady } = useAuth();

  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refDrafts, setRefDrafts] = useState<Record<string, string>>({});
  const [savedRefId, setSavedRefId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CitizenReport | null>(null);

  const loadReports = async (uid: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const items = await firestoreReportRepository.listReports(uid);
      setReports(items);
      const initialRefs: Record<string, string> = {};
      items.forEach((r) => {
        initialRefs[r.id] = r.officialReferenceNumber ?? '';
      });
      setRefDrafts(initialRefs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load personal reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      void loadReports(user.uid);
    } else {
      setReports([]);
    }
  }, [authReady, user]);

  const handleSaveReference = async (report: CitizenReport) => {
    if (!user) return;
    const refVal = (refDrafts[report.id] ?? '').trim();
    if (!refVal) return;
    try {
      await firestoreReportRepository.updateReportStatus(
        user.uid,
        report.id,
        'user_reported_submission',
        refVal,
      );
      await loadReports(user.uid);
      setSavedRefId(report.id);
      window.setTimeout(() => setSavedRefId(null), 2200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update reference number.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    try {
      await firestoreReportRepository.deleteReport(user.uid, deleteTarget.id);
      setDeleteTarget(null);
      await loadReports(user.uid);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete report.');
    }
  };

  return (
    <div className="cf-container py-10 sm:py-14 max-w-4xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow={t('auth.account')}
          title={t('routes.myReports.title')}
          description={t('routes.myReports.description')}
        />
        <Link to={ROUTES.REPORT} className="no-underline">
          <GlassButton variant="accent">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            {t('myReports.newReport')}
          </GlassButton>
        </Link>
      </div>

      {!authReady ? (
        <SkeletonList count={3} label={t('common.loading')} />
      ) : !user ? (
        <EmptyState
          icon={<FolderKanban className="h-7 w-7" aria-hidden="true" />}
          title={t('myReports.signInRequiredTitle')}
          description={t('myReports.signInRequiredDesc')}
          action={
            <Link to={ROUTES.SIGN_IN} className="no-underline">
              <Button>{t('nav.signIn')}</Button>
            </Link>
          }
        />
      ) : (
        <>
          {errorMsg && <Alert tone="emergency" title={errorMsg} />}

          {loading ? (
            <SkeletonList count={3} label={t('common.loading')} />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="h-7 w-7" aria-hidden="true" />}
              title={t('myReports.emptyTitle')}
              description={t('myReports.emptyDesc')}
              action={
                <div className="flex flex-wrap gap-3">
                  <Link to={ROUTES.ASSISTANT} className="no-underline">
                    <Button>{t('nav.assistant')}</Button>
                  </Link>
                  <Link to={ROUTES.REPORT} className="no-underline">
                    <Button variant="outline">{t('myReports.newReport')}</Button>
                  </Link>
                </div>
              }
            />
          ) : (
            <RevealStagger className="space-y-4">
              {reports.map((report) => (
                <RevealItem key={report.id}>
                  <article className="cf-surface-card p-6 space-y-4 transition-colors hover:border-[var(--cf-border-strong)]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--cf-text-tertiary)]">
                        <StatusBadge
                          tone={
                            report.status === 'user_reported_submission' ||
                            report.status === 'officially_confirmed_submission'
                              ? 'success'
                              : report.status === 'official_portal_opened'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {t(`statuses.${report.status}`)}
                        </StatusBadge>
                        <span>·</span>
                        <span className="font-medium text-[var(--cf-text-secondary)]">
                          {t(`categories.${report.category}`)}
                        </span>
                        <span>·</span>
                        <span className="cf-tabular-nums">
                          {t('myReports.updatedAt', {
                            date: new Date(report.updatedAtIso).toLocaleDateString(),
                          })}
                        </span>
                      </div>
                      <h2 className="text-lg font-semibold tracking-tight text-[var(--cf-text-primary)]">
                        {report.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`${ROUTES.REPORT_REVIEW}?reportId=${encodeURIComponent(report.id)}`}
                        className="no-underline"
                      >
                        <Button size="sm" variant="outline">
                          <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                          {t('myReports.openDraft')}
                        </Button>
                      </Link>
                      <Link
                        to={`${ROUTES.ACTION_PLAN}?reportId=${encodeURIComponent(report.id)}`}
                        className="no-underline"
                      >
                        <Button size="sm" variant="outline">
                          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                          {t('myReports.viewActionPlan')}
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(report)}
                        aria-label={t('common.delete')}
                      >
                        <Trash2
                          className="h-4 w-4 text-[var(--cf-status-emergency)]"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </div>

                  <p className="text-sm text-[var(--cf-text-secondary)] line-clamp-3 leading-relaxed">
                    {report.problemSummary}
                  </p>

                  <div className="pt-3.5 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <TextInput
                        aria-label={t('review.officialRefLabel')}
                        placeholder={t('myReports.refPlaceholder')}
                        value={refDrafts[report.id] ?? ''}
                        onChange={(e) =>
                          setRefDrafts((prev) => ({
                            ...prev,
                            [report.id]: e.target.value,
                          }))
                        }
                        className="min-h-9 w-56 text-xs"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!(refDrafts[report.id] ?? '').trim()}
                        onClick={() => handleSaveReference(report)}
                      >
                        {t('myReports.saveRef')}
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {savedRefId === report.id && (
                        <span className="text-xs font-medium text-[var(--cf-status-success)]">
                          {t('myReports.refSavedNotice')}
                        </span>
                      )}
                      {report.officialReferenceNumber && (
                        <span className="cf-tabular-nums text-xs font-medium text-[var(--cf-status-success)]">
                          {t('myReports.recordedRef', {
                            ref: report.officialReferenceNumber,
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
                </RevealItem>
              ))}
            </RevealStagger>
          )}
        </>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t('myReports.deleteConfirmTitle')}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
            {t('myReports.deleteConfirmDesc', { title: deleteTarget?.title ?? '' })}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleConfirmDelete}>{t('common.delete')}</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
