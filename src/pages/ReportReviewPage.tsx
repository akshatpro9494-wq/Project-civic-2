import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Printer,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert, EmptyState, SkeletonList } from '@/components/feedback';
import { GlassButton, GlassToolbar } from '@/components/glass';
import { PreparationProgress, RevealBlock } from '@/components/motion/EditorialReveal';
import {
  Button,
  FormField,
  SectionHeading,
  Select,
  StatusBadge,
  TextArea,
  TextInput,
} from '@/components/ui';
import { downloadSolutionReportHtml, printSolutionReport } from '@/lib/reportExport';
import { useAuth, usePreferences } from '@/providers';
import {
  buildGrievancePayload,
  firestoreReportRepository,
  firestoreResourceRepository,
  publishAnonymizedCommunityEntry,
  resolveOfficialPortalForDraft,
  websiteExtensionBridge,
  type ExtensionBridgeStatus,
} from '@/services';
import {
  CONTRACT_VERSION,
  type ActionStep,
  type CitizenReport,
  type GrievanceDraft,
  type GrievanceStatus,
  type ProblemCategory,
  type UrgencyState,
  type VerifiedResource,
} from '@/types';

interface ReviewLocationState {
  draft?: GrievanceDraft;
  urgency?: UrgencyState;
  actionSteps?: ActionStep[];
  verifiedResourceIds?: string[];
  problemSummary?: string;
}

const CATEGORIES: ProblemCategory[] = [
  'civic_issues',
  'public_safety',
  'health_awareness',
  'education',
  'other',
];

export function ReportReviewPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const locationState = (location.state as ReviewLocationState | null) ?? null;
  const reportIdParam = searchParams.get('reportId');

  const [loading, setLoading] = useState(Boolean(reportIdParam && !locationState?.draft));
  const [reportId, setReportId] = useState<string>(
    reportIdParam || locationState?.draft?.id || `rep_${Date.now()}`,
  );
  const [category, setCategory] = useState<ProblemCategory>(
    locationState?.draft?.category ?? 'civic_issues',
  );
  const [subcategory, setSubcategory] = useState(locationState?.draft?.subcategory ?? '');
  const [stateName, setStateName] = useState(
    locationState?.draft?.location?.state ?? 'Madhya Pradesh',
  );
  const [district, setDistrict] = useState(locationState?.draft?.location?.district ?? '');
  const [locality, setLocality] = useState(locationState?.draft?.location?.locality ?? '');
  const [subject, setSubject] = useState(locationState?.draft?.subject ?? '');
  const [narrative, setNarrative] = useState(locationState?.draft?.narrative ?? '');
  const [suggestedAuthority, setSuggestedAuthority] = useState(
    locationState?.draft?.suggestedAuthority ?? '',
  );
  const [language, setLanguage] = useState<'en' | 'hi'>(
    locationState?.draft?.language ?? (preferences.locale === 'hi' ? 'hi' : 'en'),
  );
  const [portalId, setPortalId] = useState<string>(
    locationState?.draft?.portalId ?? 'mp-cm-helpline',
  );
  const [complainantName, setComplainantName] = useState(
    locationState?.draft?.complainantName ?? '',
  );
  const [status, setStatus] = useState<GrievanceStatus>(
    locationState?.draft?.status ?? 'local_draft',
  );
  const [approved, setApproved] = useState<boolean>(
    locationState?.draft?.citizenApprovedForHandoff ?? false,
  );
  const [officialRef, setOfficialRef] = useState<string>(
    locationState?.draft?.officialReferenceNumber ?? '',
  );
  const [urgency, setUrgency] = useState<UrgencyState>(locationState?.urgency ?? 'routine');
  const [actionSteps, setActionSteps] = useState<ActionStep[]>(locationState?.actionSteps ?? []);
  const [problemSummary, setProblemSummary] = useState<string>(
    locationState?.problemSummary ?? '',
  );
  const [resolvedResources, setResolvedResources] = useState<VerifiedResource[]>([]);
  const [shareCommunity, setShareCommunity] = useState(false);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'emergency'; text: string } | null>(
    null,
  );
  const [extStatus, setExtStatus] = useState<ExtensionBridgeStatus | null>(null);
  const [approvedSnapshot,setApprovedSnapshot] = useState<string|null>(null);
  const [extBusy,setExtBusy] = useState(false);
  const [extResult,setExtResult] = useState<string|null>(null);

  useEffect(() => {
    let active = true;
    async function loadFromFirestore() {
      if (!reportIdParam || !user) {
        setLoading(false);
        return;
      }
      try {
        const loaded: CitizenReport | null = await firestoreReportRepository.getReport(
          user.uid,
          reportIdParam,
        );
        if (!active || !loaded) {
          setLoading(false);
          return;
        }
        setReportId(loaded.id);
        setCategory(loaded.category);
        setUrgency(loaded.urgency);
        setProblemSummary(loaded.problemSummary);
        setActionSteps(loaded.actionSteps);
        setStatus(loaded.status);
        setOfficialRef(loaded.officialReferenceNumber ?? '');
        setShareCommunity(loaded.sharedAnonymouslyToCommunity);

        if (loaded.grievanceDraft) {
          setSubcategory(loaded.grievanceDraft.subcategory ?? '');
          setStateName(loaded.grievanceDraft.state ?? 'Madhya Pradesh');
          setDistrict(loaded.grievanceDraft.district ?? '');
          setLocality(loaded.grievanceDraft.locality ?? '');
          setSubject(loaded.grievanceDraft.subject ?? loaded.title);
          setNarrative(loaded.grievanceDraft.narrative ?? loaded.description);
          setSuggestedAuthority(loaded.grievanceDraft.suggestedAuthority ?? '');
          setLanguage(loaded.grievanceDraft.language ?? 'en');
          setPortalId(loaded.grievanceDraft.portalId ?? 'mp-cm-helpline');
          setComplainantName(loaded.grievanceDraft.complainantName ?? '');
          setApproved(loaded.grievanceDraft.citizenApprovedForHandoff ?? false);
        } else {
          setSubject(loaded.title);
          setNarrative(loaded.description);
        }

        if (loaded.verifiedResourceIds.length > 0) {
          const res = await firestoreResourceRepository.resolveResourcesByIds(
            loaded.verifiedResourceIds,
          );
          if (active) setResolvedResources(res);
        }
      } catch (err) {
        if (active) {
          setFeedback({
            tone: 'emergency',
            text: err instanceof Error ? err.message : 'Unable to load saved report.',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadFromFirestore();
    return () => {
      active = false;
    };
  }, [reportIdParam, user]);

  useEffect(() => {
    if (locationState?.verifiedResourceIds?.length) {
      void firestoreResourceRepository
        .resolveResourcesByIds(locationState.verifiedResourceIds)
        .then(setResolvedResources);
    }
  }, [locationState?.verifiedResourceIds]);

  const targetPortal = resolveOfficialPortalForDraft({
    location: { state: stateName },
    portalId,
  });

  const currentDraft: GrievanceDraft = {
    contractVersion: CONTRACT_VERSION,
    id: reportId,
    problemId: reportId,
    category,
    subcategory: subcategory || undefined,
    subject: subject || 'Untitled grievance',
    narrative: narrative || '',
    suggestedAuthority: suggestedAuthority || targetPortal.portalName,
    language,
    portalId,
    complainantName: complainantName || undefined,
    location: {
      state: stateName,
      district,
      locality: locality || undefined,
    },
    status,
    targetPortal,
    citizenApprovedForHandoff: approved,
    officialReferenceNumber: officialRef || undefined,
    updatedAtIso: new Date().toISOString(),
  };

  const handoffPayload = buildGrievancePayload(currentDraft);
  const handoffKey = JSON.stringify(handoffPayload);
  const extensionApproved = approved && approvedSnapshot === handoffKey;
  useEffect(() => {
    setApproved(false);
    setApprovedSnapshot(null);
  }, [category,subcategory,stateName,district,locality,subject,narrative,suggestedAuthority,language,portalId,complainantName]);

  const copyText = async (key: string, value: string) => {
    if (!value.trim()) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFeedback({
        tone: 'emergency',
        text: t('review.clipboardFailed'),
      });
    }
  };

  const fullComplaintText = [
    `Subject: ${subject}`,
    `Category: ${t(`categories.${category}`)}${subcategory ? ` (${subcategory})` : ''}`,
    `Location: ${[locality, district, stateName].filter(Boolean).join(', ')}`,
    suggestedAuthority ? `Suggested Authority: ${suggestedAuthority}` : '',
    complainantName ? `Complainant: ${complainantName}` : '',
    '',
    narrative,
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const persistDraft = async (nextStatus: GrievanceStatus) => {
    if (!user) {
      setStatus(nextStatus);
      setFeedback({
        tone: 'success',
        text: t('review.localStatusUpdated'),
      });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await firestoreReportRepository.saveReport(user.uid, {
        id: reportId,
        title: subject.trim() || 'Citizen Grievance Draft',
        category,
        secondaryCategories: [],
        urgency,
        problemSummary: problemSummary || narrative.slice(0, 400) || subject,
        description: narrative.trim() || subject.trim(),
        actionSteps,
        verifiedResourceIds: resolvedResources.map((r) => r.id),
        grievanceDraft: {
          subcategory: subcategory.trim() || undefined,
          subject: subject.trim(),
          narrative: narrative.trim(),
          suggestedAuthority: suggestedAuthority.trim() || undefined,
          language,
          portalId,
          state: stateName.trim(),
          district: district.trim(),
          locality: locality.trim() || undefined,
          complainantName: complainantName.trim() || undefined,
          citizenApprovedForHandoff: approved,
        },
        status: nextStatus,
        officialReferenceNumber: officialRef.trim() || undefined,
        sharedAnonymouslyToCommunity: shareCommunity,
      });

      if (shareCommunity) {
        await publishAnonymizedCommunityEntry({
          entryId: `comm_${reportId}`,
          category,
          urgency,
          state: stateName.trim() || 'Unspecified',
          district: district.trim() || undefined,
        });
      }

      setStatus(nextStatus);
      setFeedback({ tone: 'success', text: t('review.savedToFirestore') });
    } catch (err) {
      setFeedback({
        tone: 'emergency',
        text: err instanceof Error ? err.message : 'Failed to save report.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCheckExtension = async () => {
    const result = await websiteExtensionBridge.detectAny();
    setExtStatus(result);
  };

  const handleSendExtension = async () => {
    if (!extensionApproved || portalId !== 'mp-cm-helpline' || extBusy) return;
    // Transfer exactly the snapshot explicitly approved by the citizen.
    const payload = JSON.parse(handoffKey) as typeof handoffPayload;
    setExtBusy(true);setExtResult(null);
    try {
      const connection = await websiteExtensionBridge.detectAny();
      setExtStatus(connection);
      if(connection.connection !== 'connected') throw new Error('Install the browser extension and test the connection first.');
      const result = await websiteExtensionBridge.sendDraft(payload,connection.target,progress => setExtResult(progress.state === 'opening' ? 'Opening the official portal…' : 'Checking supported fields…'));
      setExtResult((result.filledFields.length ? 'Filled: '+result.filledFields.join(', ')+'. ' : 'No fields were automatically filled. ')+(result.issues.length ? 'Diagnostics: '+result.issues.join(', ')+'. ' : '')+'Complete manually: '+result.manualFields.join(', ')+'. Review the official form and submit it yourself.');
    } catch(err) { setExtResult(err instanceof Error ? err.message : 'Extension handoff failed. Use manual copy.'); }
    finally { setExtBusy(false); }
  };

  if (loading) {
    return (
      <div className="cf-container py-10 sm:py-14 max-w-4xl">
        <SkeletonList count={2} label={t('common.loading')} />
      </div>
    );
  }

  if (!subject && !narrative && !reportIdParam && !locationState?.draft) {
    return (
      <div className="cf-container py-14 max-w-2xl">
        <EmptyState
          title={t('review.emptyTitle')}
          description={t('review.emptyDesc')}
          action={
            <div className="flex flex-wrap gap-3">
              <Link to={ROUTES.ASSISTANT} className="no-underline">
                <Button>{t('nav.assistant')}</Button>
              </Link>
              <Link to={ROUTES.REPORT} className="no-underline">
                <Button variant="outline">{t('manualReport.openManualForm')}</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="cf-container py-10 sm:py-14 max-w-4xl space-y-8">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <SectionHeading
            eyebrow={t('home.bridge.eyebrow')}
            title={t('routes.reportReview.title')}
            description={t('routes.reportReview.description')}
          />
          <StatusBadge tone={status === 'user_reported_submission' ? 'success' : 'info'}>
            {t(`statuses.${status}`)}
          </StatusBadge>
        </div>

        <PreparationProgress
          ariaLabel={t('home.progress.label')}
          activeIndex={
            approved ||
            status === 'official_portal_opened' ||
            status === 'user_reported_submission' ||
            status === 'officially_confirmed_submission'
              ? 2
              : 1
          }
          steps={[
            { id: 'describe', label: t('home.progress.stepDescribe') },
            { id: 'analyze', label: t('home.progress.stepAnalyze') },
            { id: 'handoff', label: t('home.progress.stepHandoff') },
          ]}
        />

        <GlassToolbar ariaLabel={t('review.editableFieldsHeading')}>
          <GlassButton
            size="sm"
            onClick={() =>
              printSolutionReport({
                title: subject || 'Citizen Report',
                problemSummary: problemSummary || narrative,
                category,
                urgency,
                actionSteps,
                resources: resolvedResources,
                grievance: {
                  subject,
                  narrative,
                  state: stateName,
                  district,
                  locality,
                  suggestedAuthority,
                  portalName: targetPortal.portalName,
                  portalUrl: targetPortal.officialUrl,
                  officialReferenceNumber: officialRef || undefined,
                },
                language,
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
                title: subject || 'Citizen Report',
                problemSummary: problemSummary || narrative,
                category,
                urgency,
                actionSteps,
                resources: resolvedResources,
                grievance: {
                  subject,
                  narrative,
                  state: stateName,
                  district,
                  locality,
                  suggestedAuthority,
                  portalName: targetPortal.portalName,
                  portalUrl: targetPortal.officialUrl,
                  officialReferenceNumber: officialRef || undefined,
                },
                language,
              })
            }
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {t('export.downloadHtml')}
          </GlassButton>
          <GlassButton size="sm" onClick={() => copyText('full', fullComplaintText)}>
            {copiedKey === 'full' ? (
              <Check className="h-4 w-4 text-[var(--cf-status-success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copiedKey === 'full' ? t('review.copied') : t('review.copyFullComplaint')}
          </GlassButton>
        </GlassToolbar>
      </div>

      <AnimatePresence>
        {copiedKey && (
          <motion.div
            key={copiedKey}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <Alert tone="success" title={t('review.copied')} />
          </motion.div>
        )}
      </AnimatePresence>

      {feedback && <Alert tone={feedback.tone} title={feedback.text} />}

      {/* Editable Grievance Fields (Readable Solid Surface) */}
      <RevealBlock className="cf-surface-card p-6 sm:p-8 space-y-5">
        <h2 className="text-lg font-semibold tracking-tight">{t('review.editableFieldsHeading')}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="rev-category" label={t('manualReport.categoryLabel')}>
            <Select
              id="rev-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ProblemCategory)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`categories.${c}`)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField id="rev-subcategory" label={t('review.subcategoryLabel')}>
            <TextInput
              id="rev-subcategory"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              maxLength={160}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField id="rev-state" label={t('manualReport.stateLabel')}>
            <TextInput
              id="rev-state"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              maxLength={100}
            />
          </FormField>
          <FormField id="rev-district" label={t('manualReport.districtLabel')}>
            <TextInput
              id="rev-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              maxLength={100}
            />
          </FormField>
          <FormField id="rev-locality" label={t('manualReport.localityLabel')}>
            <TextInput
              id="rev-locality"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              maxLength={160}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="rev-authority" label={t('review.authorityLabel')}>
            <TextInput
              id="rev-authority"
              value={suggestedAuthority}
              onChange={(e) => setSuggestedAuthority(e.target.value)}
              maxLength={240}
            />
          </FormField>
          <FormField
            id="rev-complainant"
            label={t('review.complainantNameLabel')}
            hint={t('review.complainantNameHint')}
          >
            <TextInput
              id="rev-complainant"
              value={complainantName}
              onChange={(e) => setComplainantName(e.target.value)}
              maxLength={120}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="rev-portal" label={t('review.portalTargetLabel')}>
            <Select
              id="rev-portal"
              value={portalId}
              onChange={(e) => setPortalId(e.target.value)}
            >
              <option value="mp-cm-helpline">Madhya Pradesh CM Helpline (181)</option>
              <option value="cpgrams">CPGRAMS (pgportal.gov.in)</option>
            </Select>
          </FormField>
          <FormField id="rev-language" label={t('review.draftLanguageLabel')}>
            <Select
              id="rev-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'en' | 'hi')}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </Select>
          </FormField>
        </div>

        <FormField id="rev-subject" label={t('manualReport.subjectLabel')}>
          <div className="flex gap-2">
            <TextInput
              id="rev-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={240}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyText('subject', subject)}
              aria-label={t('review.copySubject')}
            >
              {copiedKey === 'subject' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </FormField>

        <FormField id="rev-narrative" label={t('manualReport.descriptionLabel')}>
          <div className="space-y-2">
            <TextArea
              id="rev-narrative"
              rows={6}
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              maxLength={5000}
            />
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyText('narrative', narrative)}
              >
                {copiedKey === 'narrative' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedKey === 'narrative' ? t('review.copied') : t('review.copyDescription')}
              </Button>
            </div>
          </div>
        </FormField>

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

        <label className="flex items-start gap-2.5 text-sm font-medium text-[var(--cf-text-primary)] cursor-pointer pt-4 border-t border-[var(--cf-border-subtle)] leading-relaxed">
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => {setApproved(e.target.checked);setApprovedSnapshot(e.target.checked ? handoffKey : null);}}
            className="mt-1 accent-[var(--cf-color-accent)]"
          />
          <span>{t('review.citizenApprovalCheckbox')}</span>
        </label>

        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => persistDraft(approved ? 'ready_for_handoff' : 'ready_for_review')}
            disabled={saving || status === 'officially_confirmed_submission'}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? t('common.saving') : t('review.saveDraft')}
          </Button>
        </div>
      </RevealBlock>

      {/* Official Government Portal Handoff */}
      <RevealBlock className="cf-surface-card p-6 sm:p-8 space-y-5" delay={0.05}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{t('review.handoffHeading')}</h2>
            <p className="text-sm text-[var(--cf-text-secondary)]">{targetPortal.portalName}</p>
          </div>
          <StatusBadge tone="warning">{t('review.manualOtpRequired')}</StatusBadge>
        </div>

        <Alert
          tone="info"
          title={t('review.handoffHonestyTitle')}
          description={t('review.handoffProductionDesc', {defaultValue:'Grievance Bridge (ALPHA) attempts to fill supported fields on the MP CM Helpline form; live compatibility is unverified. Review every field, complete verification, and submit yourself. Manual copy is always available.'})}
        />

        <div className="flex flex-wrap items-center gap-3">
          {approved ? (
            <a
              href={targetPortal.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                void persistDraft('official_portal_opened');
              }}
              className="cf-glass cf-glass-interactive cf-glass-pressable inline-flex items-center gap-2 min-h-11 px-5 rounded-[var(--cf-radius-pill)] bg-[var(--cf-color-accent)]! text-[var(--cf-color-on-accent)]! border-transparent! text-sm font-medium no-underline hover:bg-[var(--cf-color-accent-hover)]!"
            >
              {t('review.openOfficialPortal')}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <Button disabled>{t('review.approveFirstToOpen')}</Button>
          )}

          <GlassButton onClick={handleCheckExtension}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {t('review.checkExtension')}
          </GlassButton>
          {portalId === 'mp-cm-helpline' && (
            <Button disabled={!extensionApproved || extBusy || !subject.trim() || !narrative.trim() || !district.trim() || !stateName.trim()} onClick={() => void handleSendExtension()}>
              {extBusy ? t('common.loading') : t('review.sendApprovedExtension', {defaultValue:'Send approved draft to extension (ALPHA)'})}
            </Button>
          )}
        </div>
        {extResult && <Alert tone="info" title={t('review.extensionResult', {defaultValue:'Extension result'})} description={extResult} />}

        {extStatus && (
          <Alert
            tone={extStatus.connection === 'connected' ? 'success' : 'warning'}
            title={t('extensions.connectionLabel') + `: ${extStatus.connection}`}
            description={extStatus.errorMessage || `Version: ${extStatus.extensionVersion}`}
          />
        )}

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-canvas)] px-4 py-3 text-xs text-[var(--cf-text-secondary)]">
          <button
            type="button"
            aria-expanded={detailsExpanded}
            onClick={() => setDetailsExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 text-left font-medium text-[var(--cf-text-primary)] cursor-pointer"
          >
            <span>{t('review.mobileAndPayloadDetails')}</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform duration-200 ${detailsExpanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          <AnimatePresence initial={false}>
            {detailsExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="pt-3 space-y-2">
                  <p className="leading-relaxed">{t('review.mobileFallbackDesc')}</p>
                  <pre className="p-3.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] overflow-x-auto text-[11px] font-mono">
                    {JSON.stringify(handoffPayload, null, 2)}
                  </pre>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="pt-4 border-t border-[var(--cf-border-subtle)] space-y-3">
          <FormField
            id="official-ref"
            label={t('review.officialRefLabel')}
            hint={t('review.officialRefHint')}
          >
            <div className="flex flex-wrap gap-2">
              <TextInput
                id="official-ref"
                value={officialRef}
                onChange={(e) => setOfficialRef(e.target.value)}
                maxLength={120}
                placeholder="e.g., CMH-181-XXXX"
                className="max-w-sm"
              />
              <Button
                variant="outline"
                disabled={saving || !officialRef.trim()}
                onClick={() => persistDraft('user_reported_submission')}
              >
                {t('review.markSubmitted')}
              </Button>
            </div>
          </FormField>
        </div>
      </RevealBlock>
    </div>
  );
}
