import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileCheck2, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert } from '@/components/feedback';
import { GlassButton } from '@/components/glass';
import { PreparationProgress } from '@/components/motion/EditorialReveal';
import { Button, FormField, SectionHeading, Select, TextArea, TextInput } from '@/components/ui';
import { assessProblemSafety } from '@/lib/safetyLayer';
import { useAuth, usePreferences } from '@/providers';
import {
  createDraftFromManualInput,
  firestoreReportRepository,
  publishAnonymizedCommunityEntry,
  resolveOfficialPortalForDraft,
} from '@/services';
import type { ProblemCategory } from '@/types';

const CATEGORY_OPTIONS: ProblemCategory[] = [
  'civic_issues',
  'public_safety',
  'health_awareness',
  'education',
  'other',
];

export function ManualReportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { preferences } = usePreferences();

  const [category, setCategory] = useState<ProblemCategory>('civic_issues');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [stateName, setStateName] = useState('Madhya Pradesh');
  const [district, setDistrict] = useState('');
  const [locality, setLocality] = useState('');
  const [shareCommunity, setShareCommunity] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    subject?: string;
    description?: string;
    stateName?: string;
    district?: string;
  }>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const safety = description.trim() ? assessProblemSafety(description) : null;

  const validateFields = (): boolean => {
    const nextErrors: typeof fieldErrors = {};
    if (!subject.trim()) nextErrors.subject = t('manualReport.fieldRequired');
    if (!description.trim()) nextErrors.description = t('manualReport.fieldRequired');
    if (!stateName.trim()) nextErrors.stateName = t('manualReport.fieldRequired');
    if (!district.trim()) nextErrors.district = t('manualReport.fieldRequired');

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setErrorMsg(t('manualReport.validationRequired'));
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const buildDraftObject = () => {
    const id = `rep_${Date.now()}`;
    return createDraftFromManualInput({
      id,
      problemId: `prob_${Date.now()}`,
      category,
      subject: subject.trim(),
      narrative: description.trim(),
      state: stateName.trim(),
      district: district.trim(),
      locality: locality.trim() || undefined,
      language: preferences.locale === 'hi' ? 'hi' : 'en',
    });
  };

  const handleSaveDraft = async (event: FormEvent) => {
    event.preventDefault();
    if (!validateFields()) return;

    const draft = buildDraftObject();
    const urgency = assessProblemSafety(description).urgency;

    if (!user) {
      navigate(ROUTES.REPORT_REVIEW, { state: { draft, urgency } });
      return;
    }

    setSaving(true);
    setSavedNotice(null);
    try {
      const portal = resolveOfficialPortalForDraft(draft);
      await firestoreReportRepository.saveReport(user.uid, {
        id: draft.id,
        title: draft.subject,
        category: draft.category,
        secondaryCategories: [],
        urgency,
        problemSummary: draft.narrative.slice(0, 400),
        description: draft.narrative,
        actionSteps: [],
        verifiedResourceIds: safety?.recommendedResourceIds ?? [],
        grievanceDraft: {
          subject: draft.subject,
          narrative: draft.narrative,
          language: draft.language,
          portalId: draft.portalId,
          suggestedAuthority: portal.portalName,
          state: draft.location.state,
          district: draft.location.district,
          locality: draft.location.locality,
          citizenApprovedForHandoff: false,
        },
        status: 'local_draft',
        sharedAnonymouslyToCommunity: shareCommunity,
      });

      if (shareCommunity) {
        await publishAnonymizedCommunityEntry({
          entryId: `comm_${draft.id}`,
          category: draft.category,
          urgency,
          state: stateName.trim(),
          district: district.trim(),
        });
      }

      setSavedNotice(t('manualReport.savedSuccess'));
      navigate(`${ROUTES.REPORT_REVIEW}?reportId=${encodeURIComponent(draft.id)}`, {
        state: { draft, urgency },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleAssistInstead = () => {
    const combined = [
      subject.trim(),
      description.trim(),
      locality.trim(),
      district.trim(),
      stateName.trim(),
    ]
      .filter(Boolean)
      .join(' — ');
    navigate(ROUTES.ASSISTANT, { state: { initialDraft: combined } });
  };

  return (
    <div className="cf-container py-10 sm:py-14 max-w-3xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow={t('nav.report')}
          title={t('routes.report.title')}
          description={t('routes.report.description')}
        />
        <GlassButton onClick={handleAssistInstead}>
          <Sparkles className="h-4 w-4 text-[var(--cf-color-accent)]" aria-hidden="true" />
          {t('manualReport.useAssistant')}
        </GlassButton>
      </div>

      <PreparationProgress
        ariaLabel={t('home.progress.label')}
        activeIndex={0}
        steps={[
          { id: 'describe', label: t('home.progress.stepDescribe') },
          { id: 'analyze', label: t('home.progress.stepAnalyze') },
          { id: 'handoff', label: t('home.progress.stepHandoff') },
        ]}
      />

      {safety?.isImmediateEmergency && (
        <Alert
          tone="emergency"
          title={t('safety.emergencyHeading')}
          description={preferences.locale === 'hi' ? safety.noticeHi : safety.noticeEn}
        />
      )}

      {!user && (
        <Alert
          tone="info"
          title={t('manualReport.guestNoticeTitle')}
          description={t('manualReport.guestNoticeDesc')}
          action={
            <Link to={ROUTES.SIGN_IN} className="no-underline">
              <Button size="sm" variant="outline">
                {t('nav.signIn')}
              </Button>
            </Link>
          }
        />
      )}

      {errorMsg && <Alert tone="emergency" title={errorMsg} />}
      {savedNotice && <Alert tone="success" title={savedNotice} />}

      <form onSubmit={handleSaveDraft} noValidate className="cf-surface-card p-6 sm:p-8 space-y-5">
        <FormField id="report-category" label={t('manualReport.categoryLabel')}>
          <Select
            id="report-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ProblemCategory)}
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {t(`categories.${c}`)}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="report-subject"
          label={t('manualReport.subjectLabel')}
          error={fieldErrors.subject}
        >
          <TextInput
            id="report-subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (fieldErrors.subject) setFieldErrors((prev) => ({ ...prev, subject: undefined }));
            }}
            maxLength={240}
            placeholder={t('manualReport.subjectPlaceholder')}
            aria-invalid={Boolean(fieldErrors.subject)}
            required
          />
        </FormField>

        <FormField
          id="report-description"
          label={t('manualReport.descriptionLabel')}
          error={fieldErrors.description}
        >
          <TextArea
            id="report-description"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (fieldErrors.description) {
                setFieldErrors((prev) => ({ ...prev, description: undefined }));
              }
            }}
            maxLength={5000}
            placeholder={t('manualReport.descriptionPlaceholder')}
            aria-invalid={Boolean(fieldErrors.description)}
            required
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField
            id="report-state"
            label={t('manualReport.stateLabel')}
            error={fieldErrors.stateName}
          >
            <TextInput
              id="report-state"
              value={stateName}
              onChange={(e) => {
                setStateName(e.target.value);
                if (fieldErrors.stateName) {
                  setFieldErrors((prev) => ({ ...prev, stateName: undefined }));
                }
              }}
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.stateName)}
              required
            />
          </FormField>
          <FormField
            id="report-district"
            label={t('manualReport.districtLabel')}
            error={fieldErrors.district}
          >
            <TextInput
              id="report-district"
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                if (fieldErrors.district) {
                  setFieldErrors((prev) => ({ ...prev, district: undefined }));
                }
              }}
              maxLength={100}
              placeholder={t('manualReport.districtPlaceholder')}
              aria-invalid={Boolean(fieldErrors.district)}
              required
            />
          </FormField>
          <FormField id="report-locality" label={t('manualReport.localityLabel')}>
            <TextInput
              id="report-locality"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              maxLength={160}
              placeholder={t('manualReport.localityPlaceholder')}
            />
          </FormField>
        </div>

        {user && (
          <label className="flex items-start gap-2.5 text-sm text-[var(--cf-text-secondary)] cursor-pointer leading-relaxed">
            <input
              type="checkbox"
              checked={shareCommunity}
              onChange={(e) => setShareCommunity(e.target.checked)}
              className="mt-1 accent-[var(--cf-color-accent)]"
            />
            <span>{t('manualReport.shareAnonymized')}</span>
          </label>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--cf-border-subtle)]">
          <p className="text-xs text-[var(--cf-text-tertiary)] max-w-md">
            {t('manualReport.privateNote')}
          </p>
          <Button type="submit" disabled={saving}>
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            {saving
              ? t('common.saving')
              : user
                ? t('manualReport.saveAndReview')
                : t('manualReport.reviewDraft')}
          </Button>
        </div>
      </form>
    </div>
  );
}
