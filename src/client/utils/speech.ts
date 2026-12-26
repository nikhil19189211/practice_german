import type { DialogueLine } from "../../shared/types.ts";

export interface SpeechCapabilities {
  hasSynthesis: boolean;
  hasRecognition: boolean;
  hasMediaRecorder: boolean;
}

export function getSpeechCapabilities(): SpeechCapabilities {
  if (typeof window === "undefined") {
    return { hasSynthesis: false, hasRecognition: false, hasMediaRecorder: false };
  }
  const win = window as unknown as Record<string, unknown>;
  return {
    hasSynthesis: "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined",
    hasRecognition: Boolean(win.SpeechRecognition || win.webkitSpeechRecognition),
    hasMediaRecorder: typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia),
  };
}

let cachedDeVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

export function getGermanVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const refresh = () => {
    cachedDeVoices = window.speechSynthesis
      .getVoices()
      .filter((v) => v.lang.toLowerCase().startsWith("de"));
  };
  if (!voicesListenerAttached && "addEventListener" in window.speechSynthesis) {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener("voiceschanged", refresh);
  }
  refresh();
  return cachedDeVoices;
}

function pickBestGermanVoice(gender?: "female" | "male"): SpeechSynthesisVoice | null {
  const deVoices = getGermanVoices();
  if (deVoices.length === 0) return null;

  if (gender === "female") {
    const match = deVoices.find((v) =>
      /anna|petra|katja|hedda|marlene|vicki|female|google deutsch/i.test(v.name)
    );
    if (match) return match;
  }
  if (gender === "male") {
    const match = deVoices.find((v) =>
      /stefan|hans|markus|conrad|martin|male/i.test(v.name)
    );
    if (match) return match;
  }
  return deVoices[0] ?? null;
}

export function stopGermanSpeech(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakGermanText(
  text: string,
  options?: { rate?: number; gender?: "female" | "male"; pitch?: number }
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "de-DE";
    utterance.rate = options?.rate ?? 0.96;
    utterance.pitch = options?.pitch ?? (options?.gender === "male" ? 0.9 : 1.05);
    const voice = pickBestGermanVoice(options?.gender);
    if (voice) utterance.voice = voice;

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export interface DialoguePlaybackController {
  stop: () => void;
}

export function playGermanDialogue(
  lines: DialogueLine[],
  options: {
    rate: number;
    onLineStart: (index: number) => void;
    onComplete: () => void;
  }
): DialoguePlaybackController {
  let cancelled = false;
  let activeTimer: ReturnType<typeof setTimeout> | null = null;

  const run = async () => {
    for (let i = 0; i < lines.length; i++) {
      if (cancelled) return;
      options.onLineStart(i);
      const line = lines[i];
      await new Promise<void>((resolve) => {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          activeTimer = setTimeout(resolve, 1200);
          return;
        }
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          if (activeTimer) {
            clearTimeout(activeTimer);
            activeTimer = null;
          }
          resolve();
        };

        const utterance = new SpeechSynthesisUtterance(line.lineDe);
        utterance.lang = "de-DE";
        utterance.rate = options.rate;
        utterance.pitch = line.gender === "male" ? 0.88 : 1.08;
        const voice = pickBestGermanVoice(line.gender);
        if (voice) utterance.voice = voice;
        utterance.onend = finish;
        utterance.onerror = finish;
        // Guard against mobile Web Speech hangs where onend never fires
        const maxMs = Math.max(5000, Math.round((line.lineDe.length * 160) / Math.max(0.5, options.rate)));
        activeTimer = setTimeout(finish, maxMs);
        window.speechSynthesis.speak(utterance);
      });
    }
    if (!cancelled) {
      options.onComplete();
    }
  };

  stopGermanSpeech();
  void run();

  return {
    stop: () => {
      cancelled = true;
      if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = null;
      }
      stopGermanSpeech();
    },
  };
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function createGermanSpeechRecognizer(handlers: {
  onTranscript: (finalText: string, interimText: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): { start: () => void; stop: () => void } | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = "de-DE";
  recognition.continuous = true;
  recognition.interimResults = true;

  let committed = "";

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript ?? "";
      if (result.isFinal) {
        committed = `${committed} ${text}`.trim();
      } else {
        interim = `${interim} ${text}`.trim();
      }
    }
    handlers.onTranscript(committed, interim);
  };

  recognition.onerror = (event) => {
    if (event.error !== "aborted" && event.error !== "no-speech") {
      handlers.onError(`Speech recognition issue (${event.error}). You can still edit the transcript manually.`);
    }
  };

  recognition.onend = () => {
    handlers.onEnd();
  };

  return {
    start: () => {
      committed = "";
      recognition.start();
    },
    stop: () => {
      recognition.stop();
    },
  };
}
