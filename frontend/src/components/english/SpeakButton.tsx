"use client";

import { useState } from "react";
import { Loader2, Volume2 } from "lucide-react";
import { getApiBaseUrlForPath } from "@/lib/api-client";
import { cn } from "@/lib/utils";

let activeAudio: HTMLAudioElement | null = null;
const audioBlobCache = new Map<string, string>();
const MAX_AUDIO_CACHE = 100;

function getCachedAudioUrl(key: string): string | undefined {
  const existing = audioBlobCache.get(key);
  if (!existing) return undefined;
  audioBlobCache.delete(key);
  audioBlobCache.set(key, existing);
  return existing;
}

function setCachedAudioUrl(key: string, url: string) {
  if (audioBlobCache.size >= MAX_AUDIO_CACHE) {
    const oldestKey = audioBlobCache.keys().next().value;
    if (oldestKey) {
      const oldestUrl = audioBlobCache.get(oldestKey);
      if (oldestUrl) URL.revokeObjectURL(oldestUrl);
      audioBlobCache.delete(oldestKey);
    }
  }
  audioBlobCache.set(key, url);
}

export function speakEnglishFallback(
  text: string,
  accent: "en-GB" | "en-US" = "en-GB",
  rate = 0.95,
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = accent;
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}

export function SpeakButton({
  text,
  accent = "en-GB",
  gender = "female",
  rate = 1,
  label,
  size = "sm",
  className,
}: {
  text: string;
  accent?: "en-GB" | "en-US";
  gender?: "female" | "male";
  rate?: number;
  label?: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

  const handlePlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!text.trim() || loading) return;
    setLoading(true);
    try {
      if (activeAudio) {
        activeAudio.pause();
        activeAudio = null;
      }
      const cacheKey = `${accent}:${gender}:${text.trim()}`;
      const cachedUrl = getCachedAudioUrl(cacheKey);
      if (cachedUrl) {
        const audio = new Audio(cachedUrl);
        audio.playbackRate = rate;
        activeAudio = audio;
        await audio.play();
        setLoading(false);
        return;
      }

      const audioBase = getApiBaseUrlForPath("/audio/tts");
      const url = `${audioBase}/audio/tts?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(accent)}&gender=${gender}`;
      const res = await fetch(url);
      if (res.ok && res.status !== 204) {
        const blob = await res.blob();
        if (blob.size > 200) {
          const objUrl = URL.createObjectURL(blob);
          setCachedAudioUrl(cacheKey, objUrl);
          const audio = new Audio(objUrl);
          audio.playbackRate = rate;
          activeAudio = audio;
          await audio.play();
          setLoading(false);
          return;
        }
      }
      speakEnglishFallback(text, accent, rate);
    } catch {
      speakEnglishFallback(text, accent, rate);
    } finally {
      setLoading(false);
    }
  };

  const sizeCls = {
    xs: "h-7 px-2 text-[11px]",
    sm: "h-8 px-2.5 text-xs",
    md: "h-9 px-3 text-xs",
  }[size];

  return (
    <button
      type="button"
      onClick={handlePlay}
      title={`Nghe phát âm ${accent === "en-GB" ? "Anh-Anh (UK)" : "Anh-Mỹ (US)"}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-[#d5c7ad] bg-[#fffdf8] font-semibold text-[#1b365d] shadow-xs transition hover:border-[#1b365d]/60 hover:bg-[#f2ece0] active:scale-95 cursor-pointer",
        sizeCls,
        className,
      )}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8b2635]" />
      ) : (
        <Volume2 className="h-3.5 w-3.5 text-[#1b365d]" />
      )}
      {label && <span>{label}</span>}
    </button>
  );
}
