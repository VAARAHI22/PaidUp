"use client";

import { useCallback, useRef, useState } from "react";

// Minimal types for the browser's built-in speech recognition.
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

export type SpeechLang = "en-IN" | "hi-IN";

/** Voice typing using the browser's speech recognition (Chrome, Edge, Safari). */
export function useSpeech(onFinalText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<Recognition | null>(null);

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  const start = useCallback(
    (lang: SpeechLang) => {
      const w = window as unknown as {
        SpeechRecognition?: RecognitionCtor;
        webkitSpeechRecognition?: RecognitionCtor;
      };
      if (!window.isSecureContext) {
        setError(
          "Voice typing needs a secure connection. On this computer, open localhost:3000/app. On your phone, it works once PaidUp is online. You can type for now."
        );
        return;
      }
      const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
      if (!Ctor) {
        setError("Voice typing isn't available in this browser. Try Chrome or Safari, or type instead.");
        return;
      }
      setError(null);
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let live = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) onFinalText(r[0].transcript.trim());
          else live += r[0].transcript;
        }
        setInterim(live);
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          setError("Microphone access was blocked. Allow it in your browser settings, or type instead.");
        } else if (e.error === "network") {
          setError("Voice typing needs an internet connection. Please check it and try again.");
        } else if (e.error !== "aborted" && e.error !== "no-speech") {
          setError("Couldn't hear that clearly. Please try again.");
        }
      };
      rec.onend = () => {
        setListening(false);
        setInterim("");
        recRef.current = null;
      };
      recRef.current = rec;
      try {
        rec.start();
        setListening(true);
      } catch {
        recRef.current = null;
        setError("Couldn't start voice typing. Please try again, or type instead.");
      }
    },
    [onFinalText]
  );

  return { listening, interim, error, start, stop };
}
