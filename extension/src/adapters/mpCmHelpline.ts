import type { PortalMetadata } from '../../../src/schemas/domain';

/**
 * Stage 1 Adapter Specification for Madhya Pradesh CM Helpline.
 * Live compatibility is unverified; no automated DOM manipulation is implemented in Stage 1.
 */
export const MP_CM_HELPLINE_PORTAL: PortalMetadata = {
  adapterId: 'mp_cm_helpline',
  portalName: 'Madhya Pradesh CM Helpline',
  jurisdiction: 'Madhya Pradesh, India',
  officialUrl: 'https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx',
  compatibilityStatus: 'unverified',
  requiresManualOtpOrCaptcha: true,
};
