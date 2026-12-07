import { describe, expect, it } from 'vitest';
import {
  CONTRACT_VERSION,
  ExtensionHandoffSchema,
  GrievanceDraftSchema,
  ProblemInputSchema,
  UserPreferencesSchema,
} from '@/schemas';
import { IntegrationUnavailableError, stage1AIProvider } from '@/services';

describe('Shared Data Contracts & Service Boundaries', () => {
  it('validates ProblemInput contract', () => {
    const valid = ProblemInputSchema.safeParse({
      contractVersion: CONTRACT_VERSION,
      id: 'prob-1',
      description: 'Street lights on Main Road have been out for 10 days.',
      preferredLanguage: 'en',
      createdAtIso: new Date().toISOString(),
    });
    expect(valid.success).toBe(true);

    const invalid = ProblemInputSchema.safeParse({
      contractVersion: CONTRACT_VERSION,
      id: 'prob-2',
      description: '   ',
      createdAtIso: new Date().toISOString(),
    });
    expect(invalid.success).toBe(false);
  });

  it('validates GrievanceDraft statuses without assuming portal fill equals official submission', () => {
    const draft = GrievanceDraftSchema.safeParse({
      contractVersion: CONTRACT_VERSION,
      id: 'draft-1',
      problemId: 'prob-1',
      category: 'civic_issues',
      subject: 'Non-functioning street lights',
      narrative: 'Street lights have not worked for 10 days near Ward 4.',
      location: { state: 'Madhya Pradesh', district: 'Bhopal' },
      status: 'partially_filled',
      citizenApprovedForHandoff: true,
      updatedAtIso: new Date().toISOString(),
    });
    expect(draft.success).toBe(true);
  });

  it('requires citizenExplicitlyApproved=true on ExtensionHandoff', () => {
    const rejected = ExtensionHandoffSchema.safeParse({
      contractVersion: CONTRACT_VERSION,
      handoffId: 'h-1',
      draftId: 'draft-1',
      adapterId: 'mp_cm_helpline',
      targetUrl: 'https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx',
      citizenExplicitlyApproved: false,
      approvedFields: {
        subject: 'Test',
        description: 'Test description',
        categoryLabel: 'Civic Issues',
      },
      expiresAtIso: new Date().toISOString(),
    });
    expect(rejected.success).toBe(false);
  });

  it('parses UserPreferences defaults', () => {
    const parsed = UserPreferencesSchema.parse({});
    expect(parsed.theme).toBe('system');
    expect(parsed.materialQuality).toBe('balanced');
    expect(parsed.locale).toBe('en');
  });

  it('throws IntegrationUnavailableError for unconfigured Stage 1 AIProvider', async () => {
    expect(stage1AIProvider.getAvailability().configured).toBe(false);
    await expect(
      stage1AIProvider.sendAssistantMessage('thread-1', 'hello'),
    ).rejects.toBeInstanceOf(IntegrationUnavailableError);
  });
});
