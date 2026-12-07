/**
 * Shared Manifest V3 Extension Messaging Contracts (Stage 1 Scaffolding).
 * Mirrors the Zod contracts defined in src/schemas/extension.ts.
 */
export type {
  ApprovedGrievancePayload,
  BrowserTarget,
  ExtensionConnectionStatus,
  ExtensionErrorCode,
  ExtensionFillResult,
  ExtensionHandoff,
  PortalAdapterId,
} from '../../../src/schemas/extension';

export const EXTENSION_CONTRACT_VERSION = '1.0.0' as const;

export interface ExtensionHandshakePing {
  type: 'CIVIC_HANDSHAKE_PING';
  contractVersion: typeof EXTENSION_CONTRACT_VERSION;
  browserTarget: 'opera_gx' | 'chrome' | 'edge';
}

export interface ExtensionHandshakeAck {
  type: 'CIVIC_HANDSHAKE_ACK';
  extensionVersion: string;
  supportedAdapters: Array<'mp_cm_helpline'>;
}
