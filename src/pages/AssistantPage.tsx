import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookmarkPlus,
  Download,
  ExternalLink,
  FileText,
  MessageSquarePlus,
  Mic,
  MicOff,
  PanelLeft,
  Phone,
  Printer,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/app/routes';
import { Alert, EmptyState, TypingIndicator } from '@/components/feedback';
import { PreparationProgress, RevealBlock } from '@/components/motion/EditorialReveal';
import {
  GlassButton,
  GlassComposer,
  GlassIconButton,
  GlassToolbar,
} from '@/components/glass';
import { Button, FormField, Select, StatusBadge, TextInput } from '@/components/ui';
import { downloadSolutionReportHtml, printSolutionReport } from '@/lib/reportExport';
import { assessProblemSafety, type SafetyAssessment } from '@/lib/safetyLayer';
import {
  createSpeechRecognizer,
  detectSpeechCapabilities,
  speakText,
  stopSpeaking,
  type BrowserSpeechRecognition,
} from '@/lib/speech';
import { useAuth, usePreferences } from '@/providers';
import {
  AIServiceRequestError,
  fetchAIStatus,
  firestoreReportRepository,
  firestoreResourceRepository,
  resolveOfficialPortalForDraft,
  sendAssistantTurn,
  type AIStatusResponse,
  type AssistantMessage,
  type SavedConversationRecord,
} from '@/services';
import {
  CONTRACT_VERSION,
  type AssistantStructuredResponse,
  type GrievanceDraft,
  type ProblemCategory,
  type VerifiedResource,
} from '@/types';

interface AssistantLocationState {
  initialDraft?: string;
}

const CATEGORIES: ProblemCategory[] = [
  'civic_issues',
  'public_safety',
  'health_awareness',
  'education',
  'other',
];

export function AssistantPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as AssistantLocationState | null) ?? null;

  const { user, getIdToken } = useAuth();
  const { preferences } = usePreferences();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);
  const [conversationId, setConversationId] = useState<string>(() => `conv_${Date.now()}`);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [composerValue, setComposerValue] = useState<string>(
    locationState?.initialDraft ?? '',
  );
  const [sending, setSending] = useState(false);
  const [errorState, setErrorState] = useState<{ code: string; message: string } | null>(null);

  const [safetyState, setSafetyState] = useState<SafetyAssessment | null>(() =>
    locationState?.initialDraft ? assessProblemSafety(locationState.initialDraft) : null,
  );
  const [safetyResources, setSafetyResources] = useState<VerifiedResource[]>([]);

  const [latestResponse, setLatestResponse] = useState<AssistantStructuredResponse | null>(null);
  const [resolvedResources, setResolvedResources] = useState<VerifiedResource[]>([]);
  const [categoryOverride, setCategoryOverride] = useState<ProblemCategory | ''>('');

  const [grievanceConsentGranted, setGrievanceConsentGranted] = useState(false);
  const [localName, setLocalName] = useState('');
  const [localState, setLocalState] = useState('Madhya Pradesh');
  const [localDistrict, setLocalDistrict] = useState('');
  const [localLocality, setLocalLocality] = useState('');

  const [savedConversations, setSavedConversations] = useState<SavedConversationRecord[]>([]);
  const [savingNotice, setSavingNotice] = useState<string | null>(null);

  const speechCaps = detectSpeechCapabilities();
  const [isRecording, setIsRecording] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const recognizerRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    let active = true;
    fetchAIStatus(false)
      .then((status) => {
        if (active) setAiStatus(status);
      })
      .catch(() => {
        if (active) {
          setAiStatus({
            configured: false,
            modelAvailable: false,
            model: 'claude-haiku-5.5',
            detail: 'Unable to verify AI configuration.',
          });
        }
      });
    return () => {
      active = false;
      stopSpeaking();
      recognizerRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setSavedConversations([]);
      return;
    }
    void firestoreReportRepository
      .listSavedConversations(user.uid)
      .then(setSavedConversations)
      .catch(() => setSavedConversations([]));
  }, [user]);

  useEffect(() => {
    if (safetyState?.recommendedResourceIds.length) {
      void firestoreResourceRepository
        .resolveResourcesByIds(safetyState.recommendedResourceIds)
        .then(setSafetyResources);
    } else {
      setSafetyResources([]);
    }
  }, [safetyState]);

  useEffect(() => {
    const ids = latestResponse?.analysis.verifiedResourceIds ?? [];
    if (ids.length > 0) {
      void firestoreResourceRepository.resolveResourcesByIds(ids).then(setResolvedResources);
    } else {
      setResolvedResources([]);
    }
  }, [latestResponse]);

  const handleNewConversation = () => {
    stopSpeaking();
    setSpeakingMsgId(null);
    setConversationId(`conv_${Date.now()}`);
    setMessages([]);
    setComposerValue('');
    setLatestResponse(null);
    setCategoryOverride('');
    setSafetyState(null);
    setErrorState(null);
    setSavingNotice(null);
  };

  const executeTurn = async (nextMessages: AssistantMessage[], overrideCat?: ProblemCategory) => {
    setSending(true);
    setErrorState(null);
    setSavingNotice(null);

    const latestUser = [...nextMessages].reverse().find((m) => m.role === 'user');
    if (latestUser) {
      setSafetyState(assessProblemSafety(latestUser.content));
    }

    try {
      const idToken = await getIdToken();
      const result = await sendAssistantTurn({
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        preferredLanguage: preferences.locale === 'hi' ? 'hi' : 'en',
        grievanceConsentGranted,
        userOverrideCategory: overrideCat || (categoryOverride || undefined),
        idToken,
      });

      setSafetyState(result.safety);
      setLatestResponse(result.aiResponse);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          content: result.aiResponse.reply,
          createdAtIso: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      if (err instanceof AIServiceRequestError) {
        if (err.safety) setSafetyState(err.safety);
        setErrorState({ code: err.errorCode, message: err.message });
      } else {
        setErrorState({
          code: 'AI_UNAVAILABLE',
          message: err instanceof Error ? err.message : 'Assistant request failed.',
        });
      }
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = composerValue.trim();
    if (!trimmed || sending) return;

    const contextualPrefix =
      grievanceConsentGranted &&
      (localName.trim() || localState.trim() || localDistrict.trim() || localLocality.trim()) &&
      messages.length === 0
        ? `[Citizen context: Name=${localName.trim() || 'Not provided'}, State=${localState.trim()}, District=${localDistrict.trim() || 'Not provided'}, Locality=${localLocality.trim() || 'Not provided'}]\n`
        : '';

    const userMessage: AssistantMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: `${contextualPrefix}${trimmed}`,
      createdAtIso: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setComposerValue('');
    void executeTurn(nextMessages);
  };

  const handleRetry = () => {
    if (messages.length === 0 || sending) return;
    void executeTurn(messages);
  };

  const handleToggleRecording = () => {
    setVoiceError(null);
    if (!speechCaps.recognitionSupported) {
      setVoiceError(t('voice.unsupportedRecognition'));
      return;
    }

    if (isRecording) {
      recognizerRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const basePrefix = composerValue.trim() ? `${composerValue.trim()} ` : '';
    const recognizer = createSpeechRecognizer({
      lang: preferences.locale === 'hi' ? 'hi' : 'en',
      onTranscript: (text) => {
        setComposerValue(`${basePrefix}${text}`);
      },
      onError: (reason) => {
        setVoiceError(t('voice.recognitionError', { reason }));
        setIsRecording(false);
      },
      onEnd: () => {
        setIsRecording(false);
      },
    });

    if (!recognizer) {
      setVoiceError(t('voice.unsupportedRecognition'));
      return;
    }
    recognizerRef.current = recognizer;
    setIsRecording(true);
    recognizer.start();
  };

  const handleSpeak = (msg: AssistantMessage) => {
    if (!speechCaps.synthesisSupported) {
      setVoiceError(t('voice.unsupportedSynthesis'));
      return;
    }
    if (speakingMsgId === msg.id) {
      stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    speakText(msg.content, preferences.locale === 'hi' ? 'hi' : 'en', () => {
      setSpeakingMsgId(null);
    });
  };

  const handleSaveConversation = async () => {
    if (!user || messages.length === 0) return;
    setSavingNotice(null);
    try {
      const title =
        latestResponse?.analysis.problemSummary.slice(0, 80) ||
        messages[0].content.slice(0, 80);
      await firestoreReportRepository.saveConversation(user.uid, {
        id: conversationId,
        title,
        language: preferences.locale === 'hi' ? 'hi' : 'en',
        messages,
        latestAnalysis: latestResponse?.analysis,
      });
      const updated = await firestoreReportRepository.listSavedConversations(user.uid);
      setSavedConversations(updated);
      setSavingNotice(t('assistant.conversationSaved'));
    } catch (err) {
      setErrorState({
        code: 'FIRESTORE_ERROR',
        message: err instanceof Error ? err.message : 'Unable to save conversation.',
      });
    }
  };

  const handleSaveAsReportAndReview = async (openReview: boolean) => {
    if (!latestResponse) return;
    const effectiveCategory =
      categoryOverride || latestResponse.analysis.primaryCategory;
    const draftState =
      latestResponse.grievanceDraft?.state || localState.trim() || 'Madhya Pradesh';
    const draftDistrict =
      latestResponse.grievanceDraft?.district || localDistrict.trim() || '';
    const draftLocality =
      latestResponse.grievanceDraft?.locality || localLocality.trim() || undefined;
    const draftSubject =
      latestResponse.grievanceDraft?.subject ||
      latestResponse.analysis.problemSummary.slice(0, 120);
    const draftNarrative =
      latestResponse.grievanceDraft?.description ||
      latestResponse.analysis.problemSummary;

    const reportId = `rep_${Date.now()}`;
    const portal = resolveOfficialPortalForDraft({
      location: { state: draftState },
      portalId: latestResponse.grievanceDraft?.portalId,
    });

    const draftObj: GrievanceDraft = {
      contractVersion: CONTRACT_VERSION,
      id: reportId,
      problemId: conversationId,
      category: effectiveCategory,
      subcategory: latestResponse.grievanceDraft?.subcategory,
      subject: draftSubject,
      narrative: draftNarrative,
      suggestedAuthority:
        latestResponse.grievanceDraft?.suggestedAuthority || portal.portalName,
      language:
        latestResponse.grievanceDraft?.language ??
        (preferences.locale === 'hi' ? 'hi' : 'en'),
      portalId: portal.adapterId === 'mp_cm_helpline' ? 'mp-cm-helpline' : 'cpgrams',
      complainantName: localName.trim() || undefined,
      location: {
        state: draftState,
        district: draftDistrict,
        locality: draftLocality,
      },
      status: 'local_draft',
      targetPortal: portal,
      citizenApprovedForHandoff: false,
      updatedAtIso: new Date().toISOString(),
    };

    if (user) {
      try {
        await firestoreReportRepository.saveReport(user.uid, {
          id: reportId,
          title: draftSubject,
          category: effectiveCategory,
          secondaryCategories: latestResponse.analysis.secondaryCategories,
          urgency: latestResponse.analysis.urgency,
          problemSummary: latestResponse.analysis.problemSummary,
          description: draftNarrative,
          actionSteps: latestResponse.analysis.actionSteps,
          verifiedResourceIds: latestResponse.analysis.verifiedResourceIds,
          grievanceDraft: {
            subcategory: draftObj.subcategory,
            subject: draftSubject,
            narrative: draftNarrative,
            suggestedAuthority: draftObj.suggestedAuthority,
            language: draftObj.language,
            portalId: draftObj.portalId,
            state: draftState,
            district: draftDistrict,
            locality: draftLocality,
            complainantName: localName.trim() || undefined,
            citizenApprovedForHandoff: false,
          },
          status: 'local_draft',
          sharedAnonymouslyToCommunity: false,
        });
        setSavingNotice(t('assistant.reportSaved'));
      } catch (err) {
        setErrorState({
          code: 'FIRESTORE_ERROR',
          message: err instanceof Error ? err.message : 'Unable to save report.',
        });
        return;
      }
    }

    if (openReview) {
      navigate(
        user
          ? `${ROUTES.REPORT_REVIEW}?reportId=${encodeURIComponent(reportId)}`
          : ROUTES.REPORT_REVIEW,
        {
          state: {
            draft: draftObj,
            urgency: latestResponse.analysis.urgency,
            actionSteps: latestResponse.analysis.actionSteps,
            verifiedResourceIds: latestResponse.analysis.verifiedResourceIds,
            problemSummary: latestResponse.analysis.problemSummary,
          },
        },
      );
    }
  };

  const effectiveCategory =
    categoryOverride || latestResponse?.analysis.primaryCategory || 'other';

  return (
    <div className="cf-container py-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-6 items-start">
        {/* Sidebar: Saved Conversations & Local Context */}
        <aside
          aria-label={t('assistant.conversationsHeading')}
          className={`${sidebarOpen ? 'block' : 'hidden'} lg:block cf-surface-card p-5 space-y-5`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-[var(--cf-text-primary)]">
              {t('assistant.conversationsHeading')}
            </h2>
            <GlassButton size="sm" onClick={handleNewConversation}>
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              {t('assistant.newConversation')}
            </GlassButton>
          </div>

          {user && messages.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={handleSaveConversation}
            >
              <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
              {t('assistant.saveConversation')}
            </Button>
          )}

          {user ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--cf-text-secondary)]">
                {t('assistant.savedThreadsHeading')}
              </p>
              {savedConversations.length === 0 ? (
                <p className="text-xs text-[var(--cf-text-tertiary)]">
                  {t('assistant.noSavedThreads')}
                </p>
              ) : (
                <ul className="divide-y divide-[var(--cf-border-subtle)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] list-none m-0 p-0 overflow-hidden">
                  {savedConversations.map((conv) => (
                    <li
                      key={conv.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-hover)] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setConversationId(conv.id);
                          setMessages(conv.messages);
                          if (conv.latestAnalysis) {
                            setLatestResponse({
                              reply: conv.messages[conv.messages.length - 1]?.content ?? '',
                              purposeMode: 'general_assistance',
                              analysis: conv.latestAnalysis,
                              grievanceDraft: null,
                            });
                          }
                        }}
                        className="text-left truncate flex-1 text-[var(--cf-text-primary)] font-medium cursor-pointer"
                      >
                        {conv.title}
                      </button>
                      <button
                        type="button"
                        aria-label={t('common.delete')}
                        onClick={async () => {
                          await firestoreReportRepository.deleteConversation(user.uid, conv.id);
                          setSavedConversations((prev) => prev.filter((c) => c.id !== conv.id));
                        }}
                        className="p-1 text-[var(--cf-text-tertiary)] hover:text-[var(--cf-status-emergency)] cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-canvas)] p-3.5 text-xs text-[var(--cf-text-secondary)] space-y-2">
              <p className="leading-relaxed">{t('assistant.guestPersistenceNote')}</p>
              <Link
                to={ROUTES.SIGN_IN}
                className="inline-block text-[var(--cf-color-accent)] font-medium hover:underline"
              >
                {t('nav.signIn')}
              </Link>
            </div>
          )}

          {/* Local Context & Stage 2 Grievance Consent */}
          <div className="pt-4 border-t border-[var(--cf-border-subtle)] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
              {t('assistant.localIdentityHeading')}
            </h3>
            <label className="flex items-start gap-2.5 text-xs text-[var(--cf-text-secondary)] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={grievanceConsentGranted}
                onChange={(e) => setGrievanceConsentGranted(e.target.checked)}
                className="mt-0.5 accent-[var(--cf-color-accent)]"
              />
              <span>{t('assistant.grievanceConsentLabel')}</span>
            </label>

            <FormField id="ctx-name" label={t('review.complainantNameLabel')}>
              <TextInput
                id="ctx-name"
                value={localName}
                onChange={(e) => setLocalName(e.target.value)}
                placeholder={t('assistant.optionalPlaceholder')}
              />
            </FormField>
            <FormField id="ctx-state" label={t('manualReport.stateLabel')}>
              <TextInput
                id="ctx-state"
                value={localState}
                onChange={(e) => setLocalState(e.target.value)}
              />
            </FormField>
            <FormField id="ctx-district" label={t('manualReport.districtLabel')}>
              <TextInput
                id="ctx-district"
                value={localDistrict}
                onChange={(e) => setLocalDistrict(e.target.value)}
                placeholder={t('assistant.optionalPlaceholder')}
              />
            </FormField>
            <FormField id="ctx-locality" label={t('manualReport.localityLabel')}>
              <TextInput
                id="ctx-locality"
                value={localLocality}
                onChange={(e) => setLocalLocality(e.target.value)}
                placeholder={t('assistant.optionalPlaceholder')}
              />
            </FormField>
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="cf-surface-card p-5 sm:p-7 flex flex-col gap-5 min-h-[68dvh]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-4">
            <div className="flex items-center gap-3">
              <GlassIconButton
                size="sm"
                label={t('assistant.conversationsHeading')}
                className="lg:hidden"
                onClick={() => setSidebarOpen((prev) => !prev)}
              >
                <PanelLeft className="h-4 w-4" aria-hidden="true" />
              </GlassIconButton>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--cf-text-primary)]">
                {t('assistant.title')}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge tone={aiStatus?.configured ? 'success' : 'warning'}>
                {aiStatus?.configured
                  ? `Claude (${aiStatus.model})`
                  : t('assistant.configRequiredBadge')}
              </StatusBadge>
            </div>
          </div>

          <PreparationProgress
            ariaLabel={t('home.progress.label')}
            activeIndex={latestResponse ? 1 : 0}
            steps={[
              { id: 'describe', label: t('home.progress.stepDescribe') },
              { id: 'analyze', label: t('home.progress.stepAnalyze') },
              { id: 'handoff', label: t('home.progress.stepHandoff') },
            ]}
          />

          <Alert
            tone="info"
            title={t('assistant.aiNoticeTitle')}
            description={t('assistant.aiNoticeDesc')}
          />

          {aiStatus && !aiStatus.configured && (
            <Alert
              tone="warning"
              title={t('assistant.unavailableTitle')}
              description={aiStatus.detail || t('assistant.unavailableDescription')}
            />
          )}

          {safetyState &&
            (safetyState.isImmediateEmergency ||
              safetyState.urgency === 'time_sensitive' ||
              safetyState.urgency === 'uncertain') && (
              <Alert
                tone={safetyState.isImmediateEmergency ? 'emergency' : 'warning'}
                title={
                  safetyState.isImmediateEmergency
                    ? t('safety.emergencyHeading')
                    : t('safety.urgentHeading')
                }
                description={
                  preferences.locale === 'hi' ? safetyState.noticeHi : safetyState.noticeEn
                }
              />
            )}

          {safetyResources.length > 0 && (
            <div className="rounded-[var(--cf-radius-lg)] border border-[var(--cf-status-emergency)]/35 bg-[var(--cf-status-emergency-bg)] p-4 sm:p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-status-emergency)]">
                {t('safety.immediateResourcesLabel')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {safetyResources.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] p-3.5 border border-[var(--cf-border-default)] space-y-1.5"
                  >
                    <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
                      {res.name}
                    </p>
                    {res.helplineNumber && (
                      <p className="cf-tabular-nums text-xs font-semibold text-[var(--cf-status-emergency)] inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {res.helplineNumber}
                      </p>
                    )}
                    <div>
                      <a
                        href={res.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[var(--cf-color-accent)] inline-flex items-center gap-1 hover:underline"
                      >
                        {res.officialUrl}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {savingNotice && <Alert tone="success" title={savingNotice} />}
          {voiceError && <Alert tone="warning" title={voiceError} />}

          {/* Message Stream */}
          <div className="flex-1 space-y-4">
            {messages.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-6 w-6 text-[var(--cf-color-accent)]" aria-hidden="true" />}
                title={t('assistant.emptyTitle')}
                description={t('assistant.emptyDescription')}
                className="border-dashed bg-[var(--cf-bg-canvas)]/50"
              />
            ) : (
              messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className={`rounded-[var(--cf-radius-lg)] border p-4 sm:p-5 space-y-2 ${
                    msg.role === 'user'
                      ? 'border-[var(--cf-color-accent)]/25 bg-[var(--cf-color-accent-subtle)] ml-4 sm:ml-12'
                      : 'border-[var(--cf-border-default)] bg-[var(--cf-bg-canvas)] mr-4 sm:mr-12'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
                      {msg.role === 'user' ? t('assistant.youLabel') : 'Claude (civic.)'}
                    </span>
                    {msg.role === 'assistant' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleSpeak(msg)}
                        aria-label={
                          speakingMsgId === msg.id
                            ? t('voice.stopSpeech')
                            : t('voice.readAloud')
                        }
                      >
                        {speakingMsgId === msg.id ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('voice.stopSpeech')}
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('voice.readAloud')}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                  <p className="text-sm sm:text-[15px] text-[var(--cf-text-primary)] whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </p>
                </motion.div>
              ))
            )}

            {sending && (
              <div className="py-1">
                <TypingIndicator label={t('assistant.thinking')} />
              </div>
            )}

            {errorState && (
              <Alert
                tone="emergency"
                title={t('assistant.errorTitle')}
                description={errorState.message}
                action={
                  <Button size="sm" variant="outline" onClick={handleRetry} disabled={sending}>
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('common.retry')}
                  </Button>
                }
              />
            )}
          </div>

          {/* Structured Analysis & Action Plan (Readable Solid Surface) */}
          {latestResponse && (
            <RevealBlock className="rounded-[var(--cf-radius-xl)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-canvas)] p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone="info">
                    {t(`categories.${effectiveCategory}`)}
                  </StatusBadge>
                  <StatusBadge
                    tone={
                      latestResponse.analysis.urgency === 'emergency'
                        ? 'emergency'
                        : latestResponse.analysis.urgency === 'time_sensitive'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {t(`urgency.${latestResponse.analysis.urgency}`)}
                  </StatusBadge>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="cat-override" className="text-xs text-[var(--cf-text-secondary)]">
                    {t('assistant.correctCategory')}:
                  </label>
                  <Select
                    id="cat-override"
                    value={effectiveCategory}
                    onChange={(e) => setCategoryOverride(e.target.value as ProblemCategory)}
                    className="min-h-9 py-1 text-xs w-auto"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {t(`categories.${c}`)}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                  {t('assistant.summaryHeading')}
                </h2>
                <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                  {latestResponse.analysis.problemSummary}
                </p>
              </div>

              {/* Three Practical Steps */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                  {t('assistant.stepsHeading')}
                </h3>
                <ol className="divide-y divide-[var(--cf-border-subtle)] rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] list-none m-0 p-0 overflow-hidden">
                  {latestResponse.analysis.actionSteps.map((step) => (
                    <li key={step.stepNumber} className="p-4 flex items-start gap-3.5">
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
                    </li>
                  ))}
                </ol>
              </div>

              {latestResponse.analysis.clarifyingQuestions.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
                    {t('assistant.followUpHeading')}
                  </h3>
                  <ul className="list-disc pl-5 text-xs sm:text-sm text-[var(--cf-text-secondary)] space-y-1">
                    {latestResponse.analysis.clarifyingQuestions.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              {resolvedResources.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                    {t('assistant.verifiedResourcesHeading')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {resolvedResources.map((res) => (
                      <div
                        key={res.id}
                        className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] p-3.5 space-y-1.5"
                      >
                        <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
                          {res.name}
                        </p>
                        <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                          {preferences.locale === 'hi'
                            ? res.descriptionHi
                            : res.descriptionEn}
                        </p>
                        <div className="flex flex-wrap gap-3 text-xs font-medium pt-0.5">
                          {res.helplineNumber && (
                            <span className="cf-tabular-nums text-[var(--cf-text-primary)]">
                              {t('resources.helplineLabel')}: {res.helplineNumber}
                            </span>
                          )}
                          <a
                            href={res.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[var(--cf-color-accent)] inline-flex items-center gap-1 hover:underline"
                          >
                            {t('resources.officialSite')}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Liquid Glass Floating Action Toolbar */}
              <GlassToolbar ariaLabel={t('assistant.reviewAndPrepareGrievance')}>
                <GlassButton
                  size="sm"
                  variant="accent"
                  onClick={() => handleSaveAsReportAndReview(true)}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  {t('assistant.reviewAndPrepareGrievance')}
                </GlassButton>
                {user && (
                  <GlassButton
                    size="sm"
                    onClick={() => handleSaveAsReportAndReview(false)}
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {t('assistant.saveToMyReports')}
                  </GlassButton>
                )}
                <GlassButton
                  size="sm"
                  onClick={() =>
                    printSolutionReport({
                      title: latestResponse.analysis.problemSummary.slice(0, 80),
                      problemSummary: latestResponse.analysis.problemSummary,
                      category: effectiveCategory,
                      urgency: latestResponse.analysis.urgency,
                      actionSteps: latestResponse.analysis.actionSteps,
                      resources: resolvedResources,
                      grievance: latestResponse.grievanceDraft
                        ? {
                            subject: latestResponse.grievanceDraft.subject,
                            narrative: latestResponse.grievanceDraft.description,
                            state: latestResponse.grievanceDraft.state,
                            district: latestResponse.grievanceDraft.district,
                            locality: latestResponse.grievanceDraft.locality,
                            suggestedAuthority:
                              latestResponse.grievanceDraft.suggestedAuthority,
                          }
                        : undefined,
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
                      title: latestResponse.analysis.problemSummary.slice(0, 80),
                      problemSummary: latestResponse.analysis.problemSummary,
                      category: effectiveCategory,
                      urgency: latestResponse.analysis.urgency,
                      actionSteps: latestResponse.analysis.actionSteps,
                      resources: resolvedResources,
                      grievance: latestResponse.grievanceDraft
                        ? {
                            subject: latestResponse.grievanceDraft.subject,
                            narrative: latestResponse.grievanceDraft.description,
                            state: latestResponse.grievanceDraft.state,
                            district: latestResponse.grievanceDraft.district,
                            locality: latestResponse.grievanceDraft.locality,
                            suggestedAuthority:
                              latestResponse.grievanceDraft.suggestedAuthority,
                          }
                        : undefined,
                      language: preferences.locale === 'hi' ? 'hi' : 'en',
                    })
                  }
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {t('export.downloadHtml')}
                </GlassButton>
              </GlassToolbar>
            </RevealBlock>
          )}

          {/* Liquid Glass Composer with Voice Input */}
          <GlassComposer
            value={composerValue}
            onChange={setComposerValue}
            onSubmit={handleSubmit}
            placeholder={t('assistant.composerPlaceholder')}
            inputLabel={t('assistant.composerPlaceholder')}
            submitLabel={sending ? t('assistant.sending') : t('assistant.send')}
            disabled={sending}
            leadingSlot={
              <div className="flex items-center gap-2">
                <GlassButton
                  type="button"
                  size="sm"
                  variant={isRecording ? 'accent' : 'default'}
                  onClick={handleToggleRecording}
                  aria-pressed={isRecording}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="h-4 w-4" aria-hidden="true" />
                      {t('voice.stopRecording')}
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" aria-hidden="true" />
                      {t('voice.startRecording')}
                    </>
                  )}
                </GlassButton>
                {isRecording && (
                  <span className="text-xs font-medium text-[var(--cf-status-emergency)]">
                    {t('voice.recordingStatus')}
                  </span>
                )}
              </div>
            }
          />
        </section>
      </div>
    </div>
  );
}
