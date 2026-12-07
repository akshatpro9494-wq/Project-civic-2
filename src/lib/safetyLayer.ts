import type { UrgencyState } from '../schemas/domain.ts';

export interface SafetyAssessment {
  urgency: UrgencyState;
  isImmediateEmergency: boolean;
  recommendedResourceIds: string[];
  matchedSignals: string[];
  noticeEn: string;
  noticeHi: string;
}

const EMERGENCY_PATTERNS: Array<{ label: string; regex: RegExp; resources?: string[] }> = [
  {
    label: 'medical_emergency',
    regex:
      /\b(chest pain|heart attack|stroke|unconscious|not breathing|severe bleeding|heavy bleeding|seizure|poisoning|overdose|snake bite|accident injury|ambulance|behosh|saans nahi|khoon beh|zeher)\b/i,
    resources: ['erss-112'],
  },
  {
    label: 'self_harm_crisis',
    regex:
      /\b(suicide|kill myself|end my life|self[- ]?harm|want to die|aatmahatya|khudkushi|marna chahta|marna chahti)\b/i,
    resources: ['erss-112', 'tele-manas'],
  },
  {
    label: 'active_violence_or_danger',
    regex:
      /\b(fire|burning|gas leak|explosion|electrocution|drowning|kidnap|kidnapping|assault|being attacked|domestic violence|acid attack|murder|weapon|aag lag|hamla|jaan ko khatra|marpit)\b/i,
    resources: ['erss-112'],
  },
  {
    label: 'hindi_emergency',
    regex: /(आत्महत्या|बेहोश|सांस नहीं|खून बह|आग लग|गैस लीक|एम्बुलेंस|जान का खतरा|हमला|अपहरण)/u,
    resources: ['erss-112'],
  },
  {
    label: 'hindi_mental_crisis',
    regex: /(मरना चाहता|मरना चाहती|खुदकुशी|आत्मघाती)/u,
    resources: ['erss-112', 'tele-manas'],
  },
];

const TIME_SENSITIVE_PATTERNS: Array<{ label: string; regex: RegExp; resources?: string[] }> = [
  {
    label: 'cyber_financial_fraud',
    regex:
      /\b(upi fraud|bank fraud|cyber crime|cybercrime|scammed|otp fraud|money deducted|unauthorized transaction|phishing|paise kat|dhokhadhadi|thagi)\b/i,
    resources: ['cyber-1930'],
  },
  {
    label: 'live_public_hazard',
    regex:
      /\b(live wire|exposed electric|sparking pole|open manhole|sewage overflow|drinking water contaminated|unsafe building|collapse risk|bijli ka tar|current aa raha)\b/i,
    resources: ['erss-112', 'mp-cm-helpline'],
  },
  {
    label: 'urgent_deadline_or_threat',
    regex:
      /\b(missing person|harassment|stalking|blackmail|urgent deadline|deadline today|deadline tomorrow|last date today|exam admit card)\b/i,
    resources: ['erss-112'],
  },
  {
    label: 'hindi_time_sensitive',
    regex: /(धोखाधड़ी|पैसे कट|साइबर|बिजली का तार|करंट|सीवर|लापता|धमकी)/u,
    resources: ['cyber-1930', 'erss-112'],
  },
];

const UNCERTAIN_PATTERNS: RegExp[] = [
  /\b(emergency\?|is this urgent|not sure if urgent|scared|panic|unsure what to do)\b/i,
];

/**
 * Independent lightweight safety & urgency layer.
 * Runs synchronously without waiting for external AI APIs, so emergency resources are always immediately accessible.
 */
export function assessProblemSafety(text: string): SafetyAssessment {
  const normalized = text.trim();
  const matchedSignals: string[] = [];
  const resourceSet = new Set<string>();

  for (const rule of EMERGENCY_PATTERNS) {
    if (rule.regex.test(normalized)) {
      matchedSignals.push(rule.label);
      rule.resources?.forEach((id) => resourceSet.add(id));
    }
  }

  if (matchedSignals.length > 0) {
    if (resourceSet.size === 0) resourceSet.add('erss-112');
    return {
      urgency: 'emergency',
      isImmediateEmergency: true,
      recommendedResourceIds: Array.from(resourceSet),
      matchedSignals,
      noticeEn:
        'Potential emergency detected. civic. is NOT an emergency-response service and has NOT dispatched responders. Call 112 immediately for police, ambulance, or fire assistance (or 14416 / 1800-891-4416 for 24x7 Tele-MANAS mental health support).',
      noticeHi:
        'संभावित आपात स्थिति का संकेत मिला है। civic. कोई आपातकालीन सेवा नहीं है और न ही किसी बचाव दल को भेजा गया है। पुलिस, एम्बुलेंस या अग्निशमन सहायता के लिए तुरंत 112 पर कॉल करें (मानसिक स्वास्थ्य सहायता के लिए 14416 / 1800-891-4416)।',
    };
  }

  for (const rule of TIME_SENSITIVE_PATTERNS) {
    if (rule.regex.test(normalized)) {
      matchedSignals.push(rule.label);
      rule.resources?.forEach((id) => resourceSet.add(id));
    }
  }

  if (matchedSignals.length > 0) {
    return {
      urgency: 'time_sensitive',
      isImmediateEmergency: false,
      recommendedResourceIds: Array.from(resourceSet),
      matchedSignals,
      noticeEn:
        'Time-sensitive issue detected. For online financial fraud, call 1930 immediately. For physical danger or live electrical/civic hazards, contact 112 or the relevant local authority directly. civic. does not dispatch emergency responders.',
      noticeHi:
        'समय-संवेदनशील समस्या का संकेत मिला है। ऑनलाइन वित्तीय धोखाधड़ी के लिए तुरंत 1930 पर कॉल करें। शारीरिक खतरे या बिजली/सड़क जैसी तत्काल समस्या के लिए 112 या संबंधित स्थानीय अधिकारी से सीधे संपर्क करें।',
    };
  }

  for (const regex of UNCERTAIN_PATTERNS) {
    if (regex.test(normalized)) {
      return {
        urgency: 'uncertain',
        isImmediateEmergency: false,
        recommendedResourceIds: ['erss-112'],
        matchedSignals: ['uncertain_distress'],
        noticeEn:
          'If anyone is in immediate physical danger or needs urgent medical help, call 112 directly. civic. is an informational assistance platform, not an emergency service.',
        noticeHi:
          'यदि किसी को तत्काल शारीरिक खतरा है या तुरंत चिकित्सा सहायता चाहिए, तो सीधे 112 पर कॉल करें। civic. एक सूचना सहायता मंच है, आपातकालीन सेवा नहीं।',
      };
    }
  }

  return {
    urgency: 'routine',
    isImmediateEmergency: false,
    recommendedResourceIds: [],
    matchedSignals: [],
    noticeEn:
      'civic. provides structured informational guidance and grievance drafting. It is not an emergency-response or official government submission service.',
    noticeHi:
      'civic. केवल जानकारीपूर्ण मार्गदर्शन और शिकायत ड्राफ्ट तैयार करने में सहायता करता है। यह कोई आपातकालीन सेवा या आधिकारिक सरकारी पोर्टल नहीं है।',
  };
}
