import {
  AssistantStructuredResponseSchema,
  type AssistantStructuredResponse,
} from '../src/schemas/domain.ts';
import { VERIFIED_RESOURCES_SEED } from '../src/data/verifiedResourcesSeed.ts';

export interface FreeModelConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistPayload {
  messages: ChatTurnInput[];
  preferredLanguage: 'en' | 'hi' | 'hinglish';
  grievanceConsentGranted: boolean;
  safetyContext: {
    urgency: string;
    isImmediateEmergency: boolean;
    recommendedResourceIds: string[];
  };
  userOverrideCategory?: string;
}

export class FreeModelError extends Error {
  public readonly statusCode: number;
  public readonly errorCode:
    | 'AI_CONFIG_REQUIRED'
    | 'AI_AUTH_FAILED'
    | 'AI_RATE_LIMITED'
    | 'AI_QUOTA_EXHAUSTED'
    | 'AI_TIMEOUT'
    | 'AI_UNAVAILABLE'
    | 'AI_INVALID_OUTPUT';

  constructor(
    statusCode: number,
    errorCode: FreeModelError['errorCode'],
    message: string,
  ) {
    super(message);
    this.name = 'FreeModelError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function getFreeModelConfig(): FreeModelConfig {
  const apiKey = (process.env.FREEMODEL_API_KEY || '').trim();
  const baseUrl = (process.env.FREEMODEL_BASE_URL || 'https://freemodel.in/v1').trim().replace(/\/+$/, '');
  const model = (process.env.FREEMODEL_MODEL || 'claude-haiku-5.5').trim();
  return { apiKey, baseUrl, model };
}

let cachedModelCheck: { checkedAt: number; available: boolean; detail: string } | null = null;

export async function verifyFreeModelAvailability(force = false): Promise<{
  configured: boolean;
  modelAvailable: boolean;
  model: string;
  detail: string;
}> {
  const { apiKey, baseUrl, model } = getFreeModelConfig();
  if (!apiKey) {
    return {
      configured: false,
      modelAvailable: false,
      model,
      detail: 'FREEMODEL_API_KEY is not configured in server environment secrets.',
    };
  }

  const now = Date.now();
  if (!force && cachedModelCheck && now - cachedModelCheck.checkedAt < 60_000) {
    return {
      configured: true,
      modelAvailable: cachedModelCheck.available,
      model,
      detail: cachedModelCheck.detail,
    };
  }

  try {
    const res = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 401 || res.status === 403) {
      cachedModelCheck = {
        checkedAt: now,
        available: false,
        detail: 'FreeModel API key authentication failed.',
      };
      return { configured: true, modelAvailable: false, model, detail: cachedModelCheck.detail };
    }

    if (!res.ok) {
      cachedModelCheck = {
        checkedAt: now,
        available: false,
        detail: `FreeModel /models returned HTTP ${res.status}.`,
      };
      return { configured: true, modelAvailable: false, model, detail: cachedModelCheck.detail };
    }

    const body = (await res.json()) as { data?: Array<{ id?: string }> };
    const modelIds = Array.isArray(body?.data) ? body.data.map((m) => m.id).filter(Boolean) : [];
    const found = modelIds.length === 0 || modelIds.includes(model);
    const detail = found
      ? `Model ${model} verified available.`
      : `Configured model ${model} was not listed by /models.`;
    cachedModelCheck = { checkedAt: now, available: found, detail };
    return { configured: true, modelAvailable: found, model, detail };
  } catch (err) {
    const detail =
      err instanceof Error && err.name === 'TimeoutError'
        ? 'Timed out while verifying FreeModel availability.'
        : 'Unable to reach FreeModel API to verify model availability.';
    return { configured: true, modelAvailable: false, model, detail };
  }
}

const VALID_RESOURCE_IDS = new Set(VERIFIED_RESOURCES_SEED.map((r) => r.id));

function buildSystemPrompt(payload: AssistPayload): string {
  const resourceMenu = VERIFIED_RESOURCES_SEED.map(
    (r) => `- ${r.id}: ${r.name} | category=${r.category} | jurisdiction=${r.jurisdiction} | purpose=${r.purpose}`,
  ).join('\n');

  const responseLanguageInstruction =
    payload.preferredLanguage === 'hi'
      ? 'Respond in clear, respectful Hindi (Devanagari script). Understand English, Hindi, or Hinglish inputs.'
      : 'Respond in clear, accessible English (or match Hinglish clarity by replying in clean English unless user asks for Hindi).';

  const consentInstruction = payload.grievanceConsentGranted
    ? 'The citizen has granted consent for contextual grievance processing. Use the citizen-provided complainant name, state, district, locality, dates, and incident facts to populate grievanceDraft accurately without inventing missing facts.'
    : 'The citizen has NOT opted into personal grievance context sharing yet. Provide guidance, ask clarifying questions, and if grievance preparation is needed, leave complainant personal details blank and suggest reviewing/editing the draft.';

  const overrideNote = payload.userOverrideCategory
    ? `The user explicitly selected category "${payload.userOverrideCategory}". Respect that as primaryCategory unless clearly unsafe.`
    : '';

  return `You are the Project-Civic (civic.) citizen assistance assistant. civic. is an independent citizen assistance platform, NOT an official government agency.
${responseLanguageInstruction}
${consentInstruction}
${overrideNote}

You support three seamless purposes in one conversation:
1. General problem assistance (practical 3-step guidance).
2. Finding verified public resources (select IDs ONLY from the verified registry below).
3. Preparing a structured government grievance draft (when appropriate and helpful).

Verified Public Resources Registry (select IDs ONLY from this list; NEVER invent helpline numbers or URLs):
${resourceMenu}

Independent safety layer pre-check: urgency=${payload.safetyContext.urgency}, immediateEmergency=${payload.safetyContext.isImmediateEmergency}.
- If emergency or medical/safety crisis: prioritize immediate emergency guidance (dial 112, or 14416 / Tele-MANAS for mental health, or 1930 for active cyber fraud). NEVER claim responders have been dispatched. NEVER give medical diagnoses or unsafe instructions.
- Do NOT invent government policies, eligibility rules, helpline numbers, portal URLs, or missing personal facts.
- Do NOT output confidence percentages.
- Output ONLY a single valid JSON object (no markdown fences, no commentary outside JSON) conforming strictly to this shape:
{
  "reply": "string (helpful conversational response, concise and clear)",
  "purposeMode": "general_assistance | resource_finder | grievance_preparation",
  "analysis": {
    "primaryCategory": "education | health_awareness | public_safety | civic_issues | other",
    "secondaryCategories": ["education | health_awareness | public_safety | civic_issues | other"],
    "problemSummary": "string (concise summary of the citizen's issue)",
    "urgency": "routine | time_sensitive | emergency | uncertain",
    "missingInformation": ["string (missing details needed, if any)"],
    "clarifyingQuestions": ["string (up to 3 concise follow-up questions if needed)"],
    "actionSteps": [
      {
        "stepNumber": 1,
        "title": "string",
        "summary": "string",
        "estimatedEffort": "string (optional)",
        "requiresExternalPortal": false
      }
    ],
    "verifiedResourceIds": ["string (ONLY IDs from the verified registry above)"],
    "grievanceAppropriate": true
  },
  "grievanceDraft": null OR {
    "category": "education | health_awareness | public_safety | civic_issues | other",
    "subcategory": "string (optional)",
    "state": "string (empty string if unknown)",
    "district": "string (empty string if unknown)",
    "locality": "string (optional)",
    "subject": "string (formal grievance subject)",
    "description": "string (formal, factual complaint text using only known facts)",
    "suggestedAuthority": "string (e.g., Municipal Corporation / MP CM Helpline / CPGRAMS)",
    "language": "en | hi",
    "portalId": "mp-cm-helpline or cpgrams"
  }
}`;
}

async function callFreeModelRaw(
  config: FreeModelConfig,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: 0.3,
        max_tokens: 1400,
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new FreeModelError(504, 'AI_TIMEOUT', 'FreeModel API request timed out. Please retry.');
    }
    throw new FreeModelError(503, 'AI_UNAVAILABLE', 'Unable to reach FreeModel API service.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new FreeModelError(
      401,
      'AI_AUTH_FAILED',
      'FreeModel API authentication failed. Verify FREEMODEL_API_KEY in server secrets.',
    );
  }
  if (response.status === 429) {
    throw new FreeModelError(
      429,
      'AI_RATE_LIMITED',
      'FreeModel API rate limit reached. Please wait a moment and retry.',
    );
  }
  if (response.status === 402) {
    throw new FreeModelError(
      402,
      'AI_QUOTA_EXHAUSTED',
      'FreeModel API quota exhausted. Please check your FreeModel account quota.',
    );
  }
  if (!response.ok) {
    let errText = '';
    try {
      errText = (await response.text()).slice(0, 200);
    } catch {
      errText = '';
    }
    if (/quota|credit|insufficient/i.test(errText)) {
      throw new FreeModelError(402, 'AI_QUOTA_EXHAUSTED', 'FreeModel API quota exhausted.');
    }
    throw new FreeModelError(
      502,
      'AI_UNAVAILABLE',
      `FreeModel API returned HTTP ${response.status}.`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data?.choices?.[0]?.message?.content;
  if (!content || typeof content !== 'string') {
    throw new FreeModelError(502, 'AI_INVALID_OUTPUT', 'FreeModel API returned an empty response.');
  }
  return content;
}

function extractJsonCandidate(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const jsonText = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(jsonText);
  } catch {
    const firstBrace = jsonText.indexOf('{');
    const lastBrace = jsonText.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(jsonText.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Could not parse JSON from FreeModel output');
  }
}

export async function runClaudeAssistance(
  payload: AssistPayload,
): Promise<AssistantStructuredResponse> {
  const config = getFreeModelConfig();
  if (!config.apiKey) {
    throw new FreeModelError(
      503,
      'AI_CONFIG_REQUIRED',
      'FreeModel API key (FREEMODEL_API_KEY) is not configured in server secrets.',
    );
  }

  const systemPrompt = buildSystemPrompt(payload);
  // Retain bounded context (last 10 messages)
  const boundedTurns = payload.messages.slice(-10);

  const apiMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...boundedTurns,
  ];

  const firstRaw = await callFreeModelRaw(config, apiMessages);

  let parsedResult: AssistantStructuredResponse | null = null;
  let parseFailureMessage = '';

  try {
    const candidate = extractJsonCandidate(firstRaw);
    const validated = AssistantStructuredResponseSchema.safeParse(candidate);
    if (validated.success) {
      parsedResult = validated.data;
    } else {
      parseFailureMessage = validated.error.issues
        .slice(0, 4)
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ');
    }
  } catch (err) {
    parseFailureMessage = err instanceof Error ? err.message : 'Invalid JSON';
  }

  // At most ONE bounded repair attempt if schema validation failed
  if (!parsedResult) {
    const repairMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPrompt },
      ...boundedTurns,
      { role: 'assistant', content: firstRaw.slice(0, 2000) },
      {
        role: 'user',
        content: `Your previous response could not be validated (${parseFailureMessage}). Return ONLY a valid JSON object matching the exact schema, with no markdown fences and no extra prose.`,
      },
    ];

    const repairedRaw = await callFreeModelRaw(config, repairMessages);
    try {
      const candidate = extractJsonCandidate(repairedRaw);
      const validated = AssistantStructuredResponseSchema.safeParse(candidate);
      if (validated.success) {
        parsedResult = validated.data;
      }
    } catch {
      // Handled below
    }
  }

  if (!parsedResult) {
    throw new FreeModelError(
      502,
      'AI_INVALID_OUTPUT',
      'The AI service returned a response that could not be structured reliably. Please retry.',
    );
  }

  // Filter resource IDs strictly against verified registry so AI can never inject unverified IDs
  const filteredIds = parsedResult.analysis.verifiedResourceIds.filter((id) =>
    VALID_RESOURCE_IDS.has(id),
  );
  for (const safetyId of payload.safetyContext.recommendedResourceIds) {
    if (VALID_RESOURCE_IDS.has(safetyId) && !filteredIds.includes(safetyId)) {
      filteredIds.unshift(safetyId);
    }
  }

  // Ensure independent safety urgency never gets downgraded by Claude
  const urgencyRank: Record<string, number> = {
    routine: 0,
    uncertain: 1,
    time_sensitive: 2,
    emergency: 3,
  };
  const finalUrgency =
    urgencyRank[payload.safetyContext.urgency] > urgencyRank[parsedResult.analysis.urgency]
      ? (payload.safetyContext.urgency as AssistantStructuredResponse['analysis']['urgency'])
      : parsedResult.analysis.urgency;

  return {
    ...parsedResult,
    analysis: {
      ...parsedResult.analysis,
      urgency: finalUrgency,
      verifiedResourceIds: filteredIds.slice(0, 8),
    },
  };
}
