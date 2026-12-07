export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
}

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function detectSpeechCapabilities(): SpeechCapabilities {
  if (typeof window === 'undefined') {
    return { recognitionSupported: false, synthesisSupported: false };
  }
  return {
    recognitionSupported: getSpeechRecognitionConstructor() !== null,
    synthesisSupported: 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function',
  };
}

export function createSpeechRecognizer(options: {
  lang: 'en' | 'hi';
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (reason: string) => void;
  onEnd: () => void;
}): BrowserSpeechRecognition | null {
  const Ctor = getSpeechRecognitionConstructor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = options.lang === 'hi' ? 'hi-IN' : 'en-IN';
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let combined = '';
    let hasFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      if (result?.[0]?.transcript) {
        combined += result[0].transcript + ' ';
      }
      if (result?.isFinal) hasFinal = true;
    }
    options.onTranscript(combined.trim(), hasFinal);
  };

  recognition.onerror = (event) => {
    options.onError(event.error || 'speech_recognition_error');
  };

  recognition.onend = () => {
    options.onEnd();
  };

  return recognition;
}

export function speakText(
  text: string,
  lang: 'en' | 'hi',
  onEnd?: () => void,
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new window.SpeechSynthesisUtterance(text);
  utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.rate = 0.98;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
