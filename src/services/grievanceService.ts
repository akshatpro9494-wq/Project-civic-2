import {
  CONTRACT_VERSION,
  type GrievanceDraft,
  type PortalMetadata,
  type ProblemInput,
} from '@/types';
import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface GrievanceService {
  getAvailability(): ServiceAvailability;
  generateDraft(input: ProblemInput): Promise<GrievanceDraft>;
  resolvePortal(draft: GrievanceDraft): Promise<PortalMetadata | null>;
}

export const stage1GrievanceService: GrievanceService = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Grievance drafting and portal resolution will be connected in AI Studio.',
    };
  },
  async generateDraft() {
    throw new IntegrationUnavailableError('GrievanceService');
  },
  async resolvePortal() {
    throw new IntegrationUnavailableError('GrievanceService');
  },
};

export const OFFICIAL_PORTALS: Record<string, PortalMetadata> = {
  'mp-cm-helpline': {
    adapterId: 'mp_cm_helpline',
    portalName: 'Madhya Pradesh CM Helpline (181)',
    jurisdiction: 'Madhya Pradesh',
    officialUrl: 'https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx',
    compatibilityStatus: 'unverified',
    requiresManualOtpOrCaptcha: true,
  },
  cpgrams: {
    adapterId: 'cpgrams',
    portalName: 'CPGRAMS — Centralised Public Grievance Redress System',
    jurisdiction: 'All India (Central & State Ministries)',
    officialUrl: 'https://pgportal.gov.in/',
    compatibilityStatus: 'verified',
    requiresManualOtpOrCaptcha: true,
  },
};

export function resolveOfficialPortalForDraft(draft: {
  location?: { state?: string };
  portalId?: string;
}): PortalMetadata {
  const stateLower = (draft.location?.state || '').trim().toLowerCase();
  if (
    draft.portalId === 'mp-cm-helpline' ||
    stateLower.includes('madhya pradesh') ||
    stateLower === 'mp'
  ) {
    return OFFICIAL_PORTALS['mp-cm-helpline'];
  }
  return OFFICIAL_PORTALS.cpgrams;
}

export function createDraftFromManualInput(params: {
  id: string;
  problemId: string;
  category: GrievanceDraft['category'];
  subject: string;
  narrative: string;
  state: string;
  district: string;
  locality?: string;
  language?: 'en' | 'hi';
}): GrievanceDraft {
  const portal = resolveOfficialPortalForDraft({ location: { state: params.state } });
  return {
    contractVersion: CONTRACT_VERSION,
    id: params.id,
    problemId: params.problemId,
    category: params.category,
    subject: params.subject,
    narrative: params.narrative,
    language: params.language ?? 'en',
    portalId: portal.adapterId === 'mp_cm_helpline' ? 'mp-cm-helpline' : 'cpgrams',
    location: {
      state: params.state,
      district: params.district,
      locality: params.locality,
    },
    status: 'local_draft',
    targetPortal: portal,
    citizenApprovedForHandoff: false,
    updatedAtIso: new Date().toISOString(),
  };
}
