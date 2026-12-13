"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  Bot,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { apiGet, apiPost } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SpeakButton } from "@/components/english/SpeakButton";
import type { PronunciationFeedback, RoleplayScenarioOption } from "@/types";
import { cn } from "@/lib/utils";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

interface VoiceTurn {
  role: "user" | "assistant";
  en: string;
  vi?: string;
  tip?: string;
  pronunciation?: PronunciationFeedback;
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-[#10223d]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-[#3a2f24]">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-[#e8dec9]/70 px-1 py-0.5 font-ipa text-[11px] text-[#8b2635]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

declare global {
  interface Window {
    webkitSpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
  }
}

export function CoachOliverChatbox({
  lessonSlug,
}: {
  lessonSlug?: string;
}) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "voice">("chat");
  const [accent, setAccent] = useState<"en-GB" | "en-US">("en-GB");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      content:
        "Chào bạn! Mình là **Coach Oliver** — gia sư IELTS song ngữ Anh–Việt của bạn. Hỏi mình bất kỳ cấu trúc ngữ pháp, paraphrase Writing Task 2, phát âm IPA hay luyện nói Speaking 1–1 nhé!",
    },
  ]);

  const [scenarioId, setScenarioId] = useState("free");
  const [voiceInput, setVoiceInput] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceTurns, setVoiceTurns] = useState<VoiceTurn[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: scenariosRes } = useQuery({
    queryKey: ["ai-roleplay-scenarios"],
    queryFn: () => apiGet<RoleplayScenarioOption[]>("/ai/roleplay-scenarios"),
    enabled: open,
    staleTime: 300_000,
  });

  const scenarios = scenariosRes?.data ?? [];
  const activeScenario =
    scenarios.find((s) => s.id === scenarioId) ?? scenarios[0];

  useEffect(() => {
    if (activeScenario && voiceTurns.length === 0) {
      setVoiceTurns([
        {
          role: "assistant",
          en: activeScenario.opener.enReply,
          vi: activeScenario.opener.viMeaning,
          tip: activeScenario.opener.coachingTip,
        },
      ]);
    }
  }, [activeScenario, voiceTurns.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, voiceTurns, open, tab]);

  const sendChat = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;
    setInput("");
    const nextHistory: ChatMsg[] = [...messages, { role: "user", content: text }];
    setMessages(nextHistory);
    setSending(true);
    try {
      const res = await apiPost<{ reply: string }>(
        "/ai/chat",
        {
          message: text,
          history: nextHistory.slice(-8),
          lessonSlug,
        },
        session?.accessToken,
      );
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.data.reply },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      const isOffline =
        msg.includes("500") ||
        msg.includes("503") ||
        msg.includes("Network Error");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: isOffline
            ? "Không kết nối được tới **Backend API (cổng 3001)**. Bạn hãy kiểm tra đã cấu hình `DATABASE_URL` trong `backend/.env` và chạy `npm run start:dev` ở thư mục `backend/` nhé!"
            : msg || "Coach Oliver tạm bận một chút, bạn thử gửi lại nhé!",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const sendVoiceTurn = async (rawText?: string) => {
    const text = (rawText ?? voiceInput).trim();
    if (!text || sending) return;
    if (!session?.accessToken) {
      setVoiceTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          en: "Please sign in first to unlock live 1-on-1 IELTS Voice Roleplay & Pronunciation Coach!",
          vi: "Bạn vui lòng đăng nhập để sử dụng đối thoại giọng nói 1–1 & chấm phát âm cùng Coach Oliver nhé!",
        },
      ]);
      return;
    }

    setVoiceInput("");
    setVoiceTurns((prev) => [...prev, { role: "user", en: text }]);
    setSending(true);
    try {
      const res = await apiPost<{
        enReply: string;
        viMeaning: string;
        coachingTip?: string;
        pronunciation?: PronunciationFeedback;
      }>(
        "/ai/voice-roleplay",
        {
          scenarioId,
          userSpeech: text,
          accent,
          bilingual: true,
          history: voiceTurns.slice(-8).map((t) => ({ role: t.role, text: t.en })),
        },
        session.accessToken,
      );
      setVoiceTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          en: res.data.enReply,
          vi: res.data.viMeaning,
          tip: res.data.coachingTip,
          pronunciation: res.data.pronunciation,
        },
      ]);
    } catch (err) {
      setVoiceTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          en: "Sorry, I missed that — could you repeat your answer?",
          vi: err instanceof Error ? err.message : "Kết nối gián đoạn, bạn thử nói lại nhé!",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const toggleMic = () => {
    if (typeof window === "undefined") return;
    const SpeechRec = window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceInput("Trình duyệt chưa hỗ trợ mic Web Speech — bạn có thể gõ câu trả lời tiếng Anh vào đây!");
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = accent;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setVoiceInput(transcript);
        void sendVoiceTurn(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex items-center gap-2 rounded-full border-2 border-[#d5b874] bg-gradient-to-br from-[#1b365d] via-[#132847] to-[#8b2635] px-3.5 py-2 text-xs font-bold text-[#fffdf8] shadow-[0_12px_28px_-6px_rgba(16,34,61,0.55)] transition hover:scale-[1.03] active:scale-95 lg:right-5 lg:bottom-5 cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fffdf8]/15 text-[#f7e2b5]">
          <Bot className="h-4 w-4" />
        </span>
        <span className="text-left leading-tight pr-0.5">
          <span className="block text-[10px] font-medium text-[#f7e2b5]">
            Gia sư IELTS 24/7
          </span>
          Coach Oliver AI
        </span>
      </button>
    );
  }

  return (
    <div className="fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex h-[540px] w-[min(410px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border-2 border-[#1b365d] bg-[#fffdf8] shadow-[0_24px_60px_-14px_rgba(16,34,61,0.5)] lg:right-6 lg:bottom-6">
      <div className="flex items-center justify-between bg-gradient-to-r from-[#1b365d] to-[#132847] px-4 py-3 text-[#fffdf8]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d5b874]/60 bg-[#8b2635] text-[#fffdf8]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-editorial text-sm font-bold leading-tight">
              Coach Oliver · ELlearn AI
            </h3>
            <p className="text-[11px] text-[#e8d9b8]">
              IELTS Examiner & Pronunciation Coach
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          aria-label="Đóng Coach Oliver"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex border-b border-[#e4dac5] bg-[#f7f4ec] p-1.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 transition cursor-pointer",
            tab === "chat"
              ? "bg-[#1b365d] text-white shadow-xs"
              : "text-[#556070] hover:text-[#10223d]",
          )}
        >
          <MessageSquare className="h-3.5 w-3.5" /> Hỏi đáp IELTS
        </button>
        <button
          type="button"
          onClick={() => setTab("voice")}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 transition cursor-pointer",
            tab === "voice"
              ? "bg-[#8b2635] text-white shadow-xs"
              : "text-[#556070] hover:text-[#10223d]",
          )}
        >
          <Mic className="h-3.5 w-3.5" /> Speaking 1–1
        </button>
      </div>

      {tab === "voice" && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e4dac5] bg-[#faf6eb] px-3 py-2">
          <select
            value={scenarioId}
            onChange={(e) => {
              const id = e.target.value;
              setScenarioId(id);
              const found = scenarios.find((s) => s.id === id);
              if (found) {
                setVoiceTurns([
                  {
                    role: "assistant",
                    en: found.opener.enReply,
                    vi: found.opener.viMeaning,
                    tip: found.opener.coachingTip,
                  },
                ]);
              }
            }}
            className="min-w-0 flex-1 rounded-lg border border-[#d5c7ad] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#162032]"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                [{s.level.replace("_", " ")}] {s.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setAccent((a) => (a === "en-GB" ? "en-US" : "en-GB"))}
            className="rounded-lg border border-[#d5c7ad] bg-white px-2 py-1.5 text-[11px] font-bold text-[#1b365d] cursor-pointer"
          >
            {accent === "en-GB" ? "Anh-Anh (UK)" : "Anh-Mỹ (US)"}
          </button>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {tab === "chat" ? (
          <>
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap",
                  m.role === "user"
                    ? "ml-auto bg-[#1b365d] text-[#fffdf8]"
                    : "border border-[#dfd3bc] bg-[#f7f4ec] text-[#162032]",
                )}
              >
                {m.role === "assistant"
                  ? renderFormattedText(m.content)
                  : m.content}
              </div>
            ))}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  "Nâng cấp câu 'Traffic is very bad' lên Band 7.5",
                  "Phân biệt Although và Despite nhanh gọn",
                  "Cách phát âm cặp /θ/ và /ð/ không bị ngọng",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendChat(q)}
                    className="rounded-xl border border-[#d5c7ad] bg-[#fffdf8] px-2.5 py-1.5 text-left text-[11px] font-medium text-[#1b365d] hover:bg-[#efe7d6] cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          voiceTurns.map((t, idx) => (
            <div
              key={idx}
              className={cn(
                "max-w-[92%] rounded-2xl p-3 text-xs",
                t.role === "user"
                  ? "ml-auto bg-[#1b365d] text-white"
                  : "border border-[#dfd3bc] bg-[#f7f4ec] text-[#162032]",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium leading-relaxed">{t.en}</p>
                {t.role === "assistant" && (
                  <SpeakButton text={t.en} accent={accent} gender="male" size="xs" />
                )}
              </div>
              {t.vi && (
                <p className="mt-1.5 border-t border-[#e4dac5] pt-1.5 text-[11px] text-[#556070]">
                  {t.vi}
                </p>
              )}
              {t.tip && (
                <p className="mt-1.5 rounded-lg bg-[#fffdf8] px-2.5 py-1.5 text-[11px] font-medium text-[#8b2635]">
                  💡 {t.tip}
                </p>
              )}
              {t.pronunciation && (
                <div className="mt-2 rounded-xl border border-[#1f4e3d]/30 bg-[#1f4e3d]/8 p-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#1f4e3d]">
                    <span className="flex items-center gap-1">
                      <Volume2 className="h-3.5 w-3.5" /> Pronunciation Coach
                    </span>
                    <Badge variant="green">{t.pronunciation.overallScore}/100</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-[#162032]">
                    {t.pronunciation.summaryVi}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
        {sending && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#f2ece0] px-3 py-2 text-xs text-[#556070]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1b365d]" />
            Coach Oliver đang phản hồi...
          </div>
        )}
      </div>

      {tab === "chat" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendChat();
          }}
          className="flex items-center gap-2 border-t border-[#e4dac5] bg-[#fffdf8] p-2.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Hỏi từ vựng, ngữ pháp, Writing, Speaking..."
            className="min-w-0 flex-1 rounded-xl border border-[#d5c7ad] bg-[#f7f4ec] px-3 py-2 text-xs focus:border-[#1b365d] focus:outline-none"
          />
          <Button type="submit" size="icon" disabled={sending || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendVoiceTurn();
          }}
          className="flex items-center gap-2 border-t border-[#e4dac5] bg-[#fffdf8] p-2.5"
        >
          <Button
            type="button"
            variant={listening ? "burgundy" : "outline"}
            size="icon"
            onClick={toggleMic}
            title="Nhấn nói tiếng Anh bằng micro"
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <input
            value={voiceInput}
            onChange={(e) => setVoiceInput(e.target.value)}
            placeholder="Nói mic hoặc gõ câu tiếng Anh..."
            className="min-w-0 flex-1 rounded-xl border border-[#d5c7ad] bg-[#f7f4ec] px-3 py-2 text-xs focus:border-[#1b365d] focus:outline-none"
          />
          <Button
            type="submit"
            variant="burgundy"
            size="icon"
            disabled={sending || !voiceInput.trim()}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      )}
    </div>
  );
}
