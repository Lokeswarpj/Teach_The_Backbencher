"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Square, Volume2, VolumeX } from "lucide-react";
import type { LanguageCode } from "@/lib/types";

interface VoicePlayButtonProps {
  text: string;
  language: LanguageCode;
  muted: boolean;
  label?: string;
}

const audioUrlCache = new Map<string, string>();

export function VoicePlayButton({
  text,
  language,
  muted,
  label = "Hear voice",
}: VoicePlayButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (muted && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setStatus("idle");
    }
  }, [muted]);

  async function handleToggle() {
    if (muted) {
      setError("Voice is muted. Tap the speaker icon at the top to unmute.");
      return;
    }

    if (status === "playing" && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setStatus("idle");
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) return;

    setError(null);
    const cacheKey = `${language}::${trimmed.slice(0, 2500)}`;

    try {
      let url = audioUrlCache.get(cacheKey);
      if (!url) {
        setStatus("loading");
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: trimmed.slice(0, 2500),
            language_code: language,
          }),
        });

        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as { error?: string };
          setError(data.error ?? "Could not play voice right now.");
          setStatus("idle");
          return;
        }

        const blob = await response.blob();
        url = URL.createObjectURL(blob);
        audioUrlCache.set(cacheKey, url);
      }

      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setStatus("idle");
      audio.onerror = () => {
        setStatus("idle");
        setError("Playback failed on this device.");
      };
      setStatus("playing");
      await audio.play();
    } catch {
      setStatus("idle");
      setError("Could not play audio. Try tapping again.");
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={status === "loading"}
        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-2 px-3.5 font-body text-[13px] font-bold transition-colors disabled:opacity-60 ${
          status === "playing"
            ? "border-[#E5383B] bg-[#E5383B] text-[#FFFDF4]"
            : "border-[#2440B3]/40 bg-[#FFFDF4] text-[#2440B3] hover:border-[#2440B3] hover:bg-[#2440B3] hover:text-[#FFFDF4]"
        }`}
      >
        {status === "loading" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : status === "playing" ? (
          <Square className="h-3 w-3 fill-current" />
        ) : muted ? (
          <VolumeX className="h-3.5 w-3.5" strokeWidth={2.2} />
        ) : (
          <Volume2 className="h-3.5 w-3.5" strokeWidth={2.2} />
        )}
        {status === "loading"
          ? "Loading…"
          : status === "playing"
            ? "Stop"
            : muted
              ? "Muted"
              : label}
      </button>
      {error && <span className="font-body text-[12px] font-bold text-[#E5383B]">{error}</span>}
    </div>
  );
}
