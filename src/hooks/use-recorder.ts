"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SpeechLang = "en-IN" | "hi-IN";
export type RecorderState = "idle" | "starting" | "recording" | "transcribing";

export const MAX_SECONDS = 30; // Sarvam's limit per recording

/** Pick an audio format this browser can record (Chrome: WebM, Safari: MP4). */
function pickMimeType(): string {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return options.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "";
}

/**
 * Records your voice and turns it into text with Sarvam (via /api/transcribe).
 * Stops by itself just before 30 seconds.
 */
export function useRecorder(onText: (text: string) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const langRef = useRef<SpeechLang>("en-IN");

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback(() => {
    if (recRef.current?.state === "recording") recRef.current.stop();
  }, []);

  const send = useCallback(
    async (blob: Blob, mimeType: string) => {
      setState("transcribing");
      try {
        const ext = mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm";
        const form = new FormData();
        form.append("audio", new File([blob], `recording.${ext}`, { type: mimeType.split(";")[0] || "audio/webm" }));
        form.append("lang", langRef.current);
        const res = await fetch("/api/transcribe", { method: "POST", body: form });
        const data = (await res.json()) as { transcript?: string; error?: string };
        if (!res.ok || !data.transcript) throw new Error(data.error || "Couldn't understand the recording.");
        onText(data.transcript);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't understand the recording. Please try again.");
      } finally {
        setState("idle");
      }
    },
    [onText]
  );

  const start = useCallback(
    async (lang: SpeechLang) => {
      setError(null);
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError(
          "Voice needs a secure connection. On this computer, open localhost:3000/app. On phones, it works once PaidUp is online. You can type for now."
        );
        return;
      }
      if (typeof MediaRecorder === "undefined") {
        setError("This browser can't record audio. Try Chrome or Safari, or type instead.");
        return;
      }
      // Show "Starting microphone…" until it's truly recording, so the first word isn't lost.
      setState("starting");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      } catch {
        setState("idle");
        setError("Microphone access was blocked. Allow it in your browser settings, or type instead.");
        return;
      }
      streamRef.current = stream;
      langRef.current = lang;
      const mimeType = pickMimeType();
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        cleanup();
        recRef.current = null;
        const type = rec.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunks, { type });
        if (blob.size < 1000) {
          setState("idle");
          setError("That was too short. Tap the mic and speak, then tap again to finish.");
          return;
        }
        void send(blob, type);
      };
      recRef.current = rec;
      // Only say "Speak now" once audio is actually being captured.
      rec.onstart = () => {
        setSeconds(0);
        setState("recording");
        const startedAt = Date.now();
        timerRef.current = setInterval(() => {
          const s = Math.floor((Date.now() - startedAt) / 1000);
          setSeconds(s);
          if (s >= MAX_SECONDS - 1) stop();
        }, 250);
      };
      rec.start();
    },
    [cleanup, send, stop]
  );

  return { state, seconds, error, start, stop };
}
