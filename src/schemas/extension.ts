import { z } from 'zod';
import { CONTRACT_VERSION } from './domain';

export const BrowserTargetSchema = z.enum(['opera_gx', 'chrome', 'edge']);
export type BrowserTarget = z.infer<typeof BrowserTargetSchema>;

export const ExtensionConnectionStatusSchema = z.enum([
  'unavailable',
  'not_detected',
  'connected',
  'incompatible_version',
]);
export type ExtensionConnectionStatus = z.infer<typeof ExtensionConnectionStatusSchema>;

export const PortalAdapterIdSchema = z.enum(['mp_cm_helpline']);
export type PortalAdapterId = z.infer<typeof PortalAdapterIdSchema>;

export const ExtensionErrorCodeSchema = z.enum([
  'PORTAL_NOT_SUPPORTED',
  'USER_APPROVAL_REQUIRED',
  'SESSION_EXPIRED',
  'FIELD_MAPPING_MISMATCH',
  'MANUAL_VERIFICATION_REQUIRED',
  'UNKNOWN_ERROR',
]);
export type ExtensionErrorCode = z.infer<typeof ExtensionErrorCodeSchema>;

export const ApprovedGrievancePayloadSchema = z.object({
  subject: z.string().min(1),
  description: z.string().min(1),
  categoryLabel: z.string().min(1),
  district: z.string().optional(),
  locality: z.string().optional(),
});
export type ApprovedGrievancePayload = z.infer<typeof ApprovedGrievancePayloadSchema>;

/**
 * Preliminary shared payload agreed with Codex for companion browser extension handoff.
 */
export const GrievancePayloadSchema = z.object({
  schemaVersion: z.literal(1),
  draftId: z.string().min(1),
  portalId: z.literal('mp-cm-helpline'),
  category: z.string().min(1),
  subcategory: z.string().optional(),
  state: z.string().min(1),
  district: z.string().min(1),
  locality: z.string().optional(),
  department: z.string().optional(),
  subject: z.string().min(1),
  description: z.string().min(1),
  language: z.enum(['en', 'hi']),
});
export type GrievancePayload = z.infer<typeof GrievancePayloadSchema>;

export const ExtensionHandoffSchema = z.object({
  contractVersion: z.literal(CONTRACT_VERSION),
  handoffId: z.string().min(1),
  draftId: z.string().min(1),
  adapterId: PortalAdapterIdSchema,
  targetUrl: z.string().url(),
  citizenExplicitlyApproved: z.literal(true),
  approvedFields: ApprovedGrievancePayloadSchema,
  grievancePayload: GrievancePayloadSchema.optional(),
  expiresAtIso: z.string().datetime(),
});
export type ExtensionHandoff = z.infer<typeof ExtensionHandoffSchema>;

export const ExtensionFillResultSchema = z.object({
  contractVersion: z.literal(CONTRACT_VERSION),
  handoffId: z.string().min(1),
  extensionVersion: z.string().min(1),
  browserTarget: BrowserTargetSchema,
  adapterId: PortalAdapterIdSchema,
  outcome: z.enum(['partially_filled', 'awaiting_verification', 'failed']),
  filledFieldKeys: z.array(z.string()),
  skippedFieldKeys: z.array(z.string()),
  errorCode: ExtensionErrorCodeSchema.optional(),
  message: z.string().optional(),
  completedAtIso: z.string().datetime(),
});
export type ExtensionFillResult = z.infer<typeof ExtensionFillResultSchema>;
