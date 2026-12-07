import type {
  AssistantStructuredResponse,
  LanguageCode,
  ProblemAnalysis,
  ProblemCategory,
  ProblemInput,
} from '@/types';
import type { SafetyAssessment } from '@/lib/safetyLayer';
import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAtIso: string;
}

export interface AssistantThread {
  id: string;
  title: string;
  messages: AssistantMessage[];
  updatedAtIso: string;
}

export interface AIProvider {
  getAvailability(): ServiceAvailability;
  analyzeProblem(input: ProblemInput): Promise<ProblemAnalysis>;
  sendAssistantMessage(threadId: string, message: string): Promise<AssistantMessage>;
}

export const stage1AIProvider: AIProvider = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Server-side Claude integration will be connected in Google AI Studio.',
    };
  },
  async analyzeProblem() {
    throw new IntegrationUnavailableError('AIProvider');
  },
  async sendAssistantMessage() {
    throw new IntegrationUnavailableError('AIProvider');
  },
};

export interface AIStatusResponse {
  configured: boolean;
  modelAvailable: boolean;
  model: string;
  detail: string;
}

export interface AssistTurnResult {
  aiResponse: AssistantStructuredResponse;
  safety: SafetyAssessment;
  privacyRedactedTypes: string[];
  authenticatedUid: string | null;
}

export class AIServiceRequestError extends Error {
  public readonly errorCode: string;
  public readonly statusCode: number;
  public readonly safety?: SafetyAssessment;

  constructor(
    statusCode: number,
    errorCode: string,
    message: string,
    safety?: SafetyAssessment,
  ) {
    super(message);
    this.name = 'AIServiceRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.safety = safety;
  }
}

export async function fetchAIStatus(verifyModel = false): Promise<AIStatusResponse> {
  const res = await fetch(`/api/ai/status${verifyModel ? '?verify=1' : ''}`);
  if (!res.ok) {
    throw new Error(`Status check failed with HTTP ${res.status}`);
  }
  return (await res.json()) as AIStatusResponse;
}

export async function sendAssistantTurn(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  preferredLanguage: LanguageCode;
  grievanceConsentGranted: boolean;
  userOverrideCategory?: ProblemCategory;
  idToken?: string | null;
}): Promise<AssistTurnResult> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.idToken) {
    headers.Authorization = `Bearer ${params.idToken}`;
  }

  let res: Response;
  try {
    res = await fetch('/api/ai/assist', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages: params.messages,
        preferredLanguage: params.preferredLanguage,
        grievanceConsentGranted: params.grievanceConsentGranted,
        ...(params.userOverrideCategory ? { userOverrideCategory: params.userOverrideCategory } : {}),
      }),
    });
  } catch {
    throw new AIServiceRequestError(
      0,
      'NETWORK_OFFLINE',
      'Unable to reach the server. Check your internet connection and retry.',
    );
  }

  const data = (await res.json()) as {
    aiResponse?: AssistantStructuredResponse;
    safety?: SafetyAssessment;
    privacyRedactedTypes?: string[];
    authenticatedUid?: string | null;
    errorCode?: string;
    message?: string;
  };

  if (!res.ok || !data.aiResponse || !data.safety) {
    throw new AIServiceRequestError(
      res.status,
      data.errorCode || 'AI_UNAVAILABLE',
      data.message || `Assistant request failed (HTTP ${res.status}).`,
      data.safety,
    );
  }

  return {
    aiResponse: data.aiResponse,
    safety: data.safety,
    privacyRedactedTypes: data.privacyRedactedTypes ?? [],
    authenticatedUid: data.authenticatedUid ?? null,
  };
}
