import type { VerifiedResource } from '../schemas/domain.ts';

/**
 * Curated initial verified public resource registry.
 * Every URL, helpline number, and jurisdiction is drawn strictly from official Government of India / State sources.
 */
export const VERIFIED_RESOURCES_SEED: VerifiedResource[] = [
  {
    id: 'erss-112',
    name: 'Emergency Response Support System (ERSS) — 112',
    category: 'public_safety',
    purpose:
      'Pan-India single emergency helpline connecting Police, Fire, Ambulance, and Women/Child emergency services.',
    jurisdiction: 'All India (National)',
    officialUrl: 'https://112.gov.in/',
    helplineNumber: '112',
    sourceUrl: 'https://112.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Dial 112 from any phone in India for immediate police, fire, medical, or personal safety emergencies. Project-Civic is not an emergency service; contact 112 directly in urgent situations.',
    descriptionHi:
      'भारत में किसी भी फोन से पुलिस, अग्निशमन, एम्बुलेंस या तत्काल सुरक्षा आपात स्थिति के लिए सीधे 112 डायल करें। civic. कोई आपातकालीन सेवा नहीं है; तत्काल सहायता के लिए 112 पर कॉल करें।',
    active: true,
    description:
      'Pan-India single emergency helpline connecting Police, Fire, Ambulance, and Women/Child emergency services.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
  {
    id: 'cyber-1930',
    name: 'National Cyber Crime Reporting Portal — 1930',
    category: 'public_safety',
    purpose:
      'Official Ministry of Home Affairs portal and 1930 helpline to report cyber crimes and online financial fraud.',
    jurisdiction: 'All India (National)',
    officialUrl: 'https://cybercrime.gov.in/',
    registrationUrl: 'https://cybercrime.gov.in/Webform/Accept.aspx',
    helplineNumber: '1930',
    sourceUrl: 'https://cybercrime.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Report online financial fraud, UPI/banking scams, and cyber harassment immediately. Call 1930 as soon as possible for financial cyber fraud to maximize transaction freeze chances.',
    descriptionHi:
      'ऑनलाइन वित्तीय धोखाधड़ी, यूपीआई/बैंकिंग ठगी और साइबर उत्पीड़न की तुरंत रिपोर्ट करें। वित्तीय साइबर धोखाधड़ी में धनराशि रोकने के लिए तुरंत 1930 पर कॉल करें।',
    active: true,
    description:
      'Official Ministry of Home Affairs portal and 1930 helpline to report cyber crimes and online financial fraud.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
  {
    id: 'mp-cm-helpline',
    name: 'Madhya Pradesh CM Helpline (181)',
    category: 'civic_issues',
    purpose:
      'Official Madhya Pradesh state citizen grievance redressal portal and toll-free 181 helpline for civic, municipal, and department complaints.',
    jurisdiction: 'Madhya Pradesh',
    officialUrl: 'https://cmhelpline.mp.gov.in/',
    registrationUrl: 'https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx',
    helplineNumber: '181',
    sourceUrl: 'https://cmhelpline.mp.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Lodge state and local civic grievances in Madhya Pradesh (water supply, electricity, roads, sanitation, municipal services, and department delays) online or by calling 181.',
    descriptionHi:
      'मध्य प्रदेश में पानी, बिजली, सड़क, स्वच्छता और सरकारी विभागों से संबंधित शिकायतें ऑनलाइन दर्ज करें या टोल-फ्री नंबर 181 पर कॉल करें।',
    active: true,
    description:
      'Official Madhya Pradesh state citizen grievance redressal portal and toll-free 181 helpline.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
  {
    id: 'cpgrams',
    name: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    category: 'civic_issues',
    purpose:
      'Government of India portal for submitting public grievances against Central Ministries, Departments, and State Governments.',
    jurisdiction: 'All India (Central & State Ministries)',
    officialUrl: 'https://pgportal.gov.in/',
    registrationUrl: 'https://pgportal.gov.in/Registration',
    sourceUrl: 'https://pgportal.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Official DARPG portal to lodge, track, and follow up on public grievances involving Central Government ministries, public sector undertakings, and participating state departments.',
    descriptionHi:
      'केंद्र सरकार के मंत्रालयों, विभागों और संबंधित राज्य विभागों से जुड़ी जन शिकायतें दर्ज करने और उनकी स्थिति ट्रैक करने के लिए आधिकारिक DARPG पोर्टल।',
    active: true,
    description:
      'Government of India portal for submitting public grievances against Central Ministries and Departments.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
  {
    id: 'diksha',
    name: 'DIKSHA — Digital Infrastructure for Knowledge Sharing',
    category: 'education',
    purpose:
      'National school education platform providing NCERT and state board digital textbooks, QR-linked lessons, and teacher/student resources.',
    jurisdiction: 'All India (National)',
    officialUrl: 'https://diksha.gov.in/',
    sourceUrl: 'https://diksha.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Access free NCERT and State Board textbooks, curriculum-aligned video lessons, and practice materials across Indian languages for school students and teachers.',
    descriptionHi:
      'स्कूली छात्रों और शिक्षकों के लिए विभिन्न भारतीय भाषाओं में निःशुल्क एनसीईआरटी और राज्य बोर्ड की पाठ्यपुस्तकें, वीडियो पाठ और अभ्यास सामग्री।',
    active: true,
    description:
      'National school education platform providing NCERT and state board digital textbooks and learning resources.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
  {
    id: 'swayam',
    name: 'SWAYAM — Study Webs of Active Learning for Young Aspiring Minds',
    category: 'education',
    purpose:
      'Government of India online learning portal offering free courses from Class 9 to post-graduation with optional certification.',
    jurisdiction: 'All India (National)',
    officialUrl: 'https://swayam.gov.in/',
    sourceUrl: 'https://swayam.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Enroll in free online courses curated by NCERT, NIOS, UGC, AICTE, and IGNOU covering school subjects, engineering, humanities, and skill development.',
    descriptionHi:
      'कक्षा 9 से स्नातकोत्तर स्तर तक एनसीईआरटी, एनआईओएस, यूजीसी, एआईसीटीई और इग्नू द्वारा तैयार निःशुल्क ऑनलाइन पाठ्यक्रमों में नामांकन करें।',
    active: true,
    description:
      'Government of India online learning portal offering free courses from Class 9 to post-graduation.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
  {
    id: 'tele-manas',
    name: 'Tele-MANAS — National Tele Mental Health Programme',
    category: 'health_awareness',
    purpose:
      '24x7 free, confidential tele-mental health counselling and support service by the Ministry of Health & Family Welfare.',
    jurisdiction: 'All India (National)',
    officialUrl: 'https://telemanas.mohfw.gov.in/',
    helplineNumber: '14416 / 1800-891-4416',
    sourceUrl: 'https://telemanas.mohfw.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Call 14416 or 1800-891-4416 anytime for free, confidential mental health counselling in multiple Indian languages from trained professionals.',
    descriptionHi:
      'प्रशिक्षित विशेषज्ञों से कई भारतीय भाषाओं में 24x7 निःशुल्क और गोपनीय मानसिक स्वास्थ्य परामर्श के लिए 14416 या 1800-891-4416 पर कॉल करें।',
    active: true,
    description:
      '24x7 free, confidential tele-mental health counselling and support service by MoHFW.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
  {
    id: 'national-scholarship-portal',
    name: 'National Scholarship Portal (NSP)',
    category: 'education',
    purpose:
      'Official Government of India portal for central and state scholarship applications, verification, and status tracking.',
    jurisdiction: 'All India (National)',
    officialUrl: 'https://scholarships.gov.in/',
    sourceUrl: 'https://scholarships.gov.in/',
    verificationDate: '2026-12-06',
    descriptionEn:
      'Apply for and check status of Central Sector, UGC, AICTE, and state scholarship schemes through the official Government of India scholarship portal.',
    descriptionHi:
      'भारत सरकार के आधिकारिक छात्रवृत्ति पोर्टल के माध्यम से केंद्रीय और राज्य छात्रवृत्ति योजनाओं के लिए आवेदन करें और स्थिति जांचें।',
    active: true,
    description:
      'Official Government of India portal for scholarship applications and verification.',
    verifiedAtIso: '2026-12-06T00:00:00.000Z',
  },
];
