import { z } from 'zod';

export const CONTRACT_VERSION = '1.0.0' as const;

export const ProblemCategorySchema = z.enum([
  'education',
  'health_awareness',
  'public_safety',
  'civic_issues',
  'other',
]);
export type ProblemCategory = z.infer<typeof ProblemCategorySchema>;

export const UrgencyStateSchema = z.enum([
  'routine',
  'time_sensitive',
  'emergency',
  'uncertain',
]);
export type UrgencyState = z.infer<typeof UrgencyStateSchema>;

export const LanguageCodeSchema = z.enum(['en', 'hi', 'hinglish']);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const ProblemInputSchema = z.object({
  contractVersion: z.literal(CONTRACT_VERSION),
  id: z.string().min(1),
  description: z.string().trim().min(1).max(4000),
  preferredLanguage: LanguageCodeSchema.default('en'),
  locationHint: z.string().trim().max(200).optional(),
  createdAtIso: z.string().datetime(),
});
export type ProblemInput = z.infer<typeof ProblemInputSchema>;

export const ActionStepSchema = z.object({
  stepNumber: z.number().int().min(1).max(3),
  title: z.string().min(1).max(200),
  summary: z.string().min(1).max(800),
  estimatedEffort: z.string().max(120).optional(),
  requiresExternalPortal: z.boolean().default(false),
});
export type ActionStep = z.infer<typeof ActionStepSchema>;

export const ProblemAnalysisSchema = z.object({
  contractVersion: z.literal(CONTRACT_VERSION),
  problemId: z.string().min(1),
  category: ProblemCategorySchema,
  secondaryCategories: z.array(ProblemCategorySchema).max(4).default([]),
  urgency: UrgencyStateSchema,
  summary: z.string().min(1).max(4000),
  missingInformation: z.array(z.string().max(300)).max(6).default([]),
  clarifyingQuestions: z.array(z.string().max(400)).max(5).default([]),
  actionSteps: z.array(ActionStepSchema).min(1).max(3),
  verifiedResourceIds: z.array(z.string().max(128)).max(10).default([]),
  grievanceAppropriate: z.boolean().default(false),
  safetyNotice: z.string().max(1000).optional(),
  generatedAtIso: z.string().datetime(),
});
export type ProblemAnalysis = z.infer<typeof ProblemAnalysisSchema>;

export const VerifiedResourceSchema = z.object({
  id: z.string().min(1).max(128),
  name: z.string().min(1).max(200),
  category: ProblemCategorySchema,
  purpose: z.string().min(1).max(600),
  jurisdiction: z.string().min(1).max(200),
  officialUrl: z.string().url().max(500),
  registrationUrl: z.string().url().max(500).optional(),
  helplineNumber: z.string().max(60).optional(),
  sourceUrl: z.string().url().max(500),
  verificationDate: z.string().min(1).max(40),
  descriptionEn: z.string().min(1).max(1000),
  descriptionHi: z.string().min(1).max(1000),
  active: z.boolean().default(true),
  // Backwards-compatible aliases
  description: z.string().min(1).max(1000).optional(),
  verifiedAtIso: z.string().datetime().optional(),
});
export type VerifiedResource = z.infer<typeof VerifiedResourceSchema>;

export const GrievanceStatusSchema = z.enum([
  'local_draft',
  'ready_for_review',
  'ready_for_handoff',
  'official_portal_opened',
  'partially_filled',
  'awaiting_verification',
  'user_reported_submission',
  'officially_confirmed_submission',
]);
export type GrievanceStatus = z.infer<typeof GrievanceStatusSchema>;

export const PortalMetadataSchema = z.object({
  adapterId: z.string().min(1),
  portalName: z.string().min(1),
  jurisdiction: z.string().min(1),
  officialUrl: z.string().url(),
  compatibilityStatus: z.enum(['unverified', 'verified', 'deprecated']),
  requiresManualOtpOrCaptcha: z.literal(true),
});
export type PortalMetadata = z.infer<typeof PortalMetadataSchema>;

export const GrievanceDraftSchema = z.object({
  contractVersion: z.literal(CONTRACT_VERSION),
  id: z.string().min(1),
  problemId: z.string().min(1),
  category: ProblemCategorySchema,
  subcategory: z.string().trim().max(160).optional(),
  subject: z.string().trim().min(1).max(240),
  narrative: z.string().trim().min(1).max(5000),
  suggestedAuthority: z.string().trim().max(240).optional(),
  language: z.enum(['en', 'hi']).default('en'),
  portalId: z.string().trim().max(80).optional(),
  complainantName: z.string().trim().max(120).optional(),
  location: z.object({
    state: z.string().max(100).optional(),
    district: z.string().max(100).optional(),
    locality: z.string().max(160).optional(),
  }),
  status: GrievanceStatusSchema,
  targetPortal: PortalMetadataSchema.optional(),
  citizenApprovedForHandoff: z.boolean().default(false),
  officialReferenceNumber: z.string().trim().max(120).optional(),
  updatedAtIso: z.string().datetime(),
});
export type GrievanceDraft = z.infer<typeof GrievanceDraftSchema>;

export const CitizenReportSchema = z.object({
  id: z.string().min(1).max(128),
  ownerId: z.string().min(1).max(128),
  title: z.string().trim().min(1).max(240),
  category: ProblemCategorySchema,
  secondaryCategories: z.array(ProblemCategorySchema).max(4).default([]),
  urgency: UrgencyStateSchema,
  problemSummary: z.string().trim().min(1).max(4000),
  description: z.string().trim().min(1).max(5000),
  actionSteps: z.array(ActionStepSchema).max(3).default([]),
  verifiedResourceIds: z.array(z.string().max(128)).max(10).default([]),
  grievanceDraft: z
    .object({
      subcategory: z.string().max(160).optional(),
      subject: z.string().max(240),
      narrative: z.string().max(5000),
      suggestedAuthority: z.string().max(240).optional(),
      language: z.enum(['en', 'hi']).default('en'),
      portalId: z.string().max(80).optional(),
      state: z.string().max(100).optional(),
      district: z.string().max(100).optional(),
      locality: z.string().max(160).optional(),
      complainantName: z.string().max(120).optional(),
      citizenApprovedForHandoff: z.boolean().default(false),
    })
    .optional(),
  status: GrievanceStatusSchema,
  officialReferenceNumber: z.string().max(120).optional(),
  sharedAnonymouslyToCommunity: z.boolean().default(false),
  createdAtIso: z.string().datetime(),
  updatedAtIso: z.string().datetime(),
});
export type CitizenReport = z.infer<typeof CitizenReportSchema>;

export const AssistantPurposeModeSchema = z.enum([
  'general_assistance',
  'resource_finder',
  'grievance_preparation',
]);
export type AssistantPurposeMode = z.infer<typeof AssistantPurposeModeSchema>;

export const AssistantStructuredResponseSchema = z.object({
  reply: z.string().min(1).max(3500),
  purposeMode: AssistantPurposeModeSchema,
  analysis: z.object({
    primaryCategory: ProblemCategorySchema,
    secondaryCategories: z.array(ProblemCategorySchema).max(4).default([]),
    problemSummary: z.string().min(1).max(1200),
    urgency: UrgencyStateSchema,
    missingInformation: z.array(z.string().max(300)).max(6).default([]),
    clarifyingQuestions: z.array(z.string().max(400)).max(5).default([]),
    actionSteps: z.array(ActionStepSchema).min(1).max(3),
    verifiedResourceIds: z.array(z.string().max(128)).max(8).default([]),
    grievanceAppropriate: z.boolean(),
  }),
  grievanceDraft: z
    .object({
      category: ProblemCategorySchema,
      subcategory: z.string().max(160).optional(),
      state: z.string().max(100).default(''),
      district: z.string().max(100).default(''),
      locality: z.string().max(160).optional(),
      subject: z.string().min(1).max(240),
      description: z.string().min(1).max(5000),
      suggestedAuthority: z.string().max(240).optional(),
      language: z.enum(['en', 'hi']).default('en'),
      portalId: z.string().max(80).default('mp-cm-helpline'),
    })
    .nullable()
    .optional(),
});
export type AssistantStructuredResponse = z.infer<typeof AssistantStructuredResponseSchema>;
