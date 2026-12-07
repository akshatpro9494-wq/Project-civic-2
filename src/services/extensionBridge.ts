import type {
  BrowserTarget,
  ExtensionConnectionStatus,
  ExtensionFillResult,
  ExtensionHandoff,
  GrievanceDraft,
  GrievancePayload,
} from '@/types';
import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface ExtensionBridge {
  getAvailability(): ServiceAvailability;
  detectConnection(target: BrowserTarget): Promise<ExtensionConnectionStatus>;
  sendApprovedHandoff(handoff: ExtensionHandoff): Promise<ExtensionFillResult>;
}

export const stage1ExtensionBridge: ExtensionBridge = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Extension packages and runtime messaging are pending Stage 2+ build.',
    };
  },
  async detectConnection() {
    return 'unavailable';
  },
  async sendApprovedHandoff() {
    throw new IntegrationUnavailableError('ExtensionBridge');
  },
};

export interface ExtensionProgressEvent {
  handoffId: string;
  phase: 'connecting' | 'opening_portal' | 'filling_fields' | 'awaiting_manual_verification' | 'error';
  message: string;
}

export interface ExtensionBridgeStatus {
  target: BrowserTarget;
  connection: ExtensionConnectionStatus;
  extensionVersion: string | null;
  lastFillResult: ExtensionFillResult | null;
  errorMessage: string | null;
}

/**
 * Converts a citizen-approved GrievanceDraft into the preliminary shared GrievancePayload
 * agreed with Codex for Opera GX, Chrome, and Edge companion extensions.
 */
export function buildGrievancePayload(draft: GrievanceDraft): GrievancePayload {
  return {
    schemaVersion: 1,
    draftId: draft.id,
    portalId: 'mp-cm-helpline',
    category: draft.category,
    ...(draft.subcategory ? { subcategory: draft.subcategory } : {}),
    state: draft.location.state?.trim() || 'Madhya Pradesh',
    district: draft.location.district?.trim() || 'Unspecified',
    ...(draft.location.locality?.trim() ? { locality: draft.location.locality.trim() } : {}),
    ...(draft.suggestedAuthority?.trim() ? { department: draft.suggestedAuthority.trim() } : {}),
    subject: draft.subject,
    description: draft.narrative,
    language: draft.language === 'hi' ? 'hi' : 'en',
  };
}

/**
 * Website-side integration boundary for Codex's Opera GX / Chrome / Edge MV3 extensions.
 * Uses window.postMessage handshake detection so real extension protocols can plug in cleanly,
 * while honestly reporting disconnected/unavailable state until Codex's extension is installed.
 */
export const websiteExtensionBridge = {
  getAvailability(): ServiceAvailability {
    return {
      configured: false,
      stageNote:
        'Companion browser extensions (Opera GX, Chrome, Edge) are being developed independently by Codex. Manual copy & official portal handoff are active.',
    };
  },

  async detectConnection(target: BrowserTarget): Promise<ExtensionBridgeStatus> {
    if (typeof window === 'undefined') {
      return {
        target,
        connection: 'unavailable',
        extensionVersion: null,
        lastFillResult: null,
        errorMessage: 'Browser runtime not available.',
      };
    }

    return new Promise((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('message', onMessage);
        resolve({
          target,
          connection: 'not_detected',
          extensionVersion: null,
          lastFillResult: null,
          errorMessage:
            'Companion extension not detected in this browser. Use copy-and-open manual portal handoff below.',
        });
      }, 350);

      function onMessage(event: MessageEvent) {
        if (event.source !== window) return;
        const data = event.data as { type?: string; extensionVersion?: string } | undefined;
        if (data?.type === 'CIVIC_HANDSHAKE_ACK') {
          settled = true;
          window.clearTimeout(timer);
          window.removeEventListener('message', onMessage);
          resolve({
            target,
            connection: 'connected',
            extensionVersion: data.extensionVersion ?? 'unknown',
            lastFillResult: null,
            errorMessage: null,
          });
        }
      }

      window.addEventListener('message', onMessage);
      window.postMessage(
        {
          type: 'CIVIC_HANDSHAKE_PING',
          contractVersion: '1.0.0',
          browserTarget: target,
        },
        window.location.origin,
      );
    });
  },

  onFillProgress(
    handoffId: string,
    listener: (progress: ExtensionProgressEvent) => void,
  ): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = (event: MessageEvent) => {
      if (event.source !== window) return;
      const data = event.data as
        | { type?: string; handoffId?: string; phase?: ExtensionProgressEvent['phase']; message?: string }
        | undefined;
      if (data?.type === 'CIVIC_FILL_PROGRESS' && data.handoffId === handoffId && data.phase) {
        listener({
          handoffId,
          phase: data.phase,
          message: data.message ?? '',
        });
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  },

  async sendApprovedHandoff(handoff: ExtensionHandoff): Promise<ExtensionFillResult> {
    if (!handoff.citizenExplicitlyApproved) {
      throw new Error('Citizen approval is required before initiating extension handoff.');
    }
    const status = await this.detectConnection('chrome');
    if (status.connection !== 'connected') {
      throw new IntegrationUnavailableError(
        'ExtensionBridge',
        'Companion browser extension is not connected. Open the official portal and copy the approved fields manually.',
      );
    }

    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        window.removeEventListener('message', onResult);
        reject(new Error('Extension handoff timed out waiting for fill result.'));
      }, 10_000);

      function onResult(event: MessageEvent) {
        if (event.source !== window) return;
        const data = event.data as { type?: string; result?: ExtensionFillResult } | undefined;
        if (data?.type === 'CIVIC_FILL_RESULT' && data.result?.handoffId === handoff.handoffId) {
          window.clearTimeout(timer);
          window.removeEventListener('message', onResult);
          resolve(data.result);
        }
      }

      window.addEventListener('message', onResult);
      window.postMessage(
        {
          type: 'CIVIC_APPROVED_HANDOFF',
          handoff,
        },
        window.location.origin,
      );
    });
  },
};
