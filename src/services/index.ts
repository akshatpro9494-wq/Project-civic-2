export { IntegrationUnavailableError } from './errors';
export type { ServiceAvailability } from './errors';
export {
  stage1AIProvider,
  fetchAIStatus,
  sendAssistantTurn,
  AIServiceRequestError,
} from './aiProvider';
export type {
  AIProvider,
  AIStatusResponse,
  AssistantMessage,
  AssistantThread,
  AssistTurnResult,
} from './aiProvider';
export { stage1AuthProvider } from './authProvider';
export type { AuthProvider, AuthSession } from './authProvider';
export { stage1ReportRepository, firestoreReportRepository } from './reportRepository';
export type { ReportRepository, SavedConversationRecord } from './reportRepository';
export { stage1ResourceRepository, firestoreResourceRepository } from './resourceRepository';
export type { ResourceQuery, ResourceRepository } from './resourceRepository';
export {
  stage1GrievanceService,
  OFFICIAL_PORTALS,
  resolveOfficialPortalForDraft,
  createDraftFromManualInput,
} from './grievanceService';
export type { GrievanceService } from './grievanceService';
export {
  stage1ExtensionBridge,
  websiteExtensionBridge,
  buildGrievancePayload,
} from './extensionBridge';
export type {
  ExtensionBridge,
  ExtensionBridgeStatus,
  ExtensionProgressEvent,
} from './extensionBridge';
export {
  stage1AnalyticsService,
  firestoreAnalyticsService,
  publishAnonymizedCommunityEntry,
} from './analyticsService';
export type {
  AnalyticsService,
  CommunityAnalyticsSnapshot,
  CommunityCategoryAggregate,
  CommunityTimelinePoint,
} from './analyticsService';
