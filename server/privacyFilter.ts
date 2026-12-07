export interface PrivacyFilterResult {
  sanitizedText: string;
  redactedTypes: string[];
}

/**
 * Strips high-risk secrets, authentication credentials, OTPs, CAPTCHA text,
 * financial numbers, and government ID numbers from text before transmitting to FreeModel.
 * When `allowGrievanceContext` is false, also strips phone numbers and emails.
 */
export function sanitizeForAI(text: string, allowGrievanceContext: boolean): PrivacyFilterResult {
  let out = text;
  const redacted = new Set<string>();

  const alwaysStrip: Array<[string, RegExp, string]> = [
    ['api_key_or_token', /\b(sk-[a-zA-Z0-9_-]{12,}|AIza[0-9A-Za-z\-_]{20,}|ghp_[a-zA-Z0-9]{20,}|Bearer\s+[a-zA-Z0-9\-_.=]+)\b/gi, '[REDACTED_CREDENTIAL]'],
    ['password_or_otp', /\b(password|passcode|pin|otp|captcha)\s*[:=is-]?\s*["']?[a-zA-Z0-9!@#$%^&*_-]{3,32}["']?/gi, '$1: [REDACTED]'],
    ['aadhaar_number', /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_GOV_ID]'],
    ['pan_number', /\b[A-Z]{5}\d{4}[A-Z]\b/g, '[REDACTED_GOV_ID]'],
    ['bank_card_or_account', /\b(?:\d[ -]*?){13,19}\b/g, '[REDACTED_FINANCIAL_NUMBER]'],
  ];

  for (const [label, regex, replacement] of alwaysStrip) {
    if (regex.test(out)) {
      redacted.add(label);
      out = out.replace(regex, replacement);
    }
  }

  if (!allowGrievanceContext) {
    const piiStrip: Array<[string, RegExp, string]> = [
      ['phone_number', /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, '[REDACTED_PHONE]'],
      ['email_address', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]'],
    ];
    for (const [label, regex, replacement] of piiStrip) {
      if (regex.test(out)) {
        redacted.add(label);
        out = out.replace(regex, replacement);
      }
    }
  }

  return {
    sanitizedText: out,
    redactedTypes: Array.from(redacted),
  };
}
