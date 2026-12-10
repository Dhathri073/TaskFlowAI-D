/**
 * useVoice
 *
 * Thin wrapper around the browser Web Speech API.
 *
 * Speech Recognition (STT):
 *   - Uses SpeechRecognition / webkitSpeechRecognition
 *   - Language defaults to 'en-US'; designed so Tamil ('ta-IN') and
 *     Telugu ('te-IN') can be passed in later without changing the hook API.
 *   - Streams interim results for a live transcript display.
 *   - Separates the STT concern from backend AI so a local Whisper/Vosk
 *     engine can replace it by swapping this hook only.
 *
 * Text-to-Speech (TTS):
 *   - Uses SpeechSynthesis (available in every modern browser).
 *   - speak(text) queues a utterance; cancel() stops it immediately.
 *
 * Permission:
 *   - On first call to startListening() the browser shows the mic prompt.
 *   - Denied permission → state.permissionDenied = true; caller shows guidance.
 *
 * Returns a stable object (no unnecessary re-renders via useCallback/useRef).
 */

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceState =
  | "idle"
  | "requesting"   // waiting for mic permission
  | "recording"    // actively capturing
  | "processing"   // STT finalising
  | "speaking"     // TTS playing
  | "unsupported"  // browser has no Web Speech API
  | "denied";      // mic permission denied

interface UseVoiceOptions {
  lang?: string;                            // BCP-47 tag, default "en-US"
  onTranscript?: (text: string) => void;   // called with final transcript
  onInterim?: (text: string) => void;      // called with live partial text
  onError?: (msg: string) => void;
}

interface UseVoiceReturn {
  state: VoiceState;
  interimText: string;
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string) => void;
  cancelSpeak: () => void;
  supported: boolean;
  permissionDenied: boolean;
}

/* Detect API support once at module load */
// Web Speech API types are not in lib.dom by default in all TS configs.
// Declare the minimum we need here so the hook compiles without adding packages.
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onstart:  ((ev: Event) => void) | null;
  onresult: ((ev: SpeechRecognitionResultEvent) => void) | null;
  onerror:  ((ev: SpeechRecognitionErrorEvt) => void) | null;
  onend:    ((ev: Event) => void) | null;
}

interface SpeechRecognitionResultEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvt extends Event {
  error: string;
}

const SpeechRecognitionCtor: (new () => SpeechRecognitionInstance) | undefined =
  typeof window !== "undefined"
    ? (window.SpeechRecognition ?? window.webkitSpeechRecognition)
    : undefined;

const ttsSupported =
  typeof window !== "undefined" && "speechSynthesis" in window;

export function useVoice({
  lang = "en-US",
  onTranscript,
  onInterim,
  onError,
}: UseVoiceOptions = {}): UseVoiceReturn {
  const [state,       setState]       = useState<VoiceState>(
    SpeechRecognitionCtor ? "idle" : "unsupported",
  );
  const [interimText, setInterimText] = useState("");
  const recognizerRef = useRef<SpeechRecognitionInstance | null>(null);

  /* ── Cleanup on unmount ── */
  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, []);

  /* ── Start recording ── */
  const startListening = useCallback(() => {
    if (!SpeechRecognitionCtor) {
      setState("unsupported");
      return;
    }
    if (recognizerRef.current) {
      recognizerRef.current.abort();
    }

    setState("requesting");
    setInterimText("");

    const rec = new SpeechRecognitionCtor();
    rec.lang = lang;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;   // single utterance; easier to reason about

    rec.onstart = () => setState("recording");

    rec.onresult = (event: SpeechRecognitionResultEvent) => {
      let interim = "";
      let final   = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += t;
        } else {
          interim += t;
        }
      }
      if (interim) {
        setInterimText(interim);
        onInterim?.(interim);
      }
      if (final) {
        setInterimText("");
        setState("processing");
        onTranscript?.(final.trim());
        setState("idle");
      }
    };

    rec.onerror = (event: SpeechRecognitionErrorEvt) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setState("denied");
      } else {
        setState("idle");
        onError?.(event.error);
      }
      setInterimText("");
    };

    rec.onend = () => {
      /* If we ended without a final result (e.g. silence timeout), go back to idle */
      setState((prev) => (prev === "recording" || prev === "requesting") ? "idle" : prev);
      setInterimText("");
    };

    recognizerRef.current = rec;
    try {
      rec.start();
    } catch {
      setState("idle");
    }
  }, [lang, onTranscript, onInterim, onError]);

  /* ── Stop recording manually ── */
  const stopListening = useCallback(() => {
    recognizerRef.current?.stop();
    setState("idle");
    setInterimText("");
  }, []);

  /* ── TTS ── */
  const speak = useCallback((text: string) => {
    if (!ttsSupported || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang  = lang;
    utter.rate  = 1.0;
    utter.pitch = 1.0;
    utter.onstart = () => setState((prev) => prev === "idle" ? "speaking" : prev);
    utter.onend   = () => setState((prev) => prev === "speaking" ? "idle" : prev);
    utter.onerror = () => setState((prev) => prev === "speaking" ? "idle" : prev);
    window.speechSynthesis.speak(utter);
  }, [lang]);

  const cancelSpeak = useCallback(() => {
    if (ttsSupported) window.speechSynthesis.cancel();
    setState((prev) => prev === "speaking" ? "idle" : prev);
  }, []);

  return {
    state,
    interimText,
    startListening,
    stopListening,
    speak,
    cancelSpeak,
    supported:       !!SpeechRecognitionCtor,
    permissionDenied: state === "denied",
  };
}
