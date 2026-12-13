"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Headphones,
  Layers,
  Loader2,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { apiGet, apiPost } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import {
  enqueueSrsReview,
  loadSrsSnapshot,
  saveSrsSnapshot,
} from "@/lib/offline-sync";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useFlashcardStore } from "@/stores/flashcard-store";
import type { AiListeningExercise, IeltsLevel, SrsCard, Vocabulary } from "@/types";
import { cn } from "@/lib/utils";

function FlashcardStudioInner() {
  const sp = useSearchParams();
  const initialMode =
    sp.get("mode") === "ai-listen"
      ? "ai-listen"
      : sp.get("mode") === "audio"
        ? "audio"
        : "srs";

  const { data: session } = useSession();
  const [tab, setTab] = useState<"srs" | "audio" | "ai-listen">(initialMode);
  const [level, setLevel] = useState<IeltsLevel>("BAND_6");
  const { cards, index, flipped, accent, setCards, setAccent, flip, next } =
    useFlashcardStore();

  // Dictation state
  const [dictInput, setDictInput] = useState("");
  const [dictRate, setDictRate] = useState(1);
  const [dictIndex, setDictIndex] = useState(0);
  const [dictFeedback, setDictFeedback] = useState<string | null>(null);
  const [showDictHint, setShowDictHint] = useState(false);

  // AI Listening state
  const [listenTopic, setListenTopic] = useState("Sustainable Urban Transport");
  const [listenData, setListenData] = useState<AiListeningExercise | null>(null);
  const [listenAnswers, setListenAnswers] = useState<Record<string, string>>({});
  const [showTranscript, setShowTranscript] = useState(false);

  const { data: dueRes, isLoading } = useQuery({
    queryKey: ["srs-due", level],
    queryFn: () =>
      apiGet<SrsCard[]>(`/srs/due?level=${level}&limit=25`, session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  const { data: dictVocabRes, isLoading: dictVocabLoading } = useQuery({
    queryKey: ["dictation-vocab", level],
    queryFn: () => apiGet<Vocabulary[]>(`/vocabulary?level=${level}&limit=30`),
    enabled: tab === "audio",
  });

  useEffect(() => {
    if (dueRes?.data) {
      setCards(dueRes.data);
      saveSrsSnapshot(dueRes.data);
    } else if (!navigator.onLine) {
      const snap = loadSrsSnapshot();
      if (snap.length > 0) setCards(snap);
    }
  }, [dueRes?.data, setCards]);

  const currentCard = cards[index];
  const dictationPool: Vocabulary[] =
    cards.length > 0
      ? cards.map((c) => c.vocabulary)
      : (dictVocabRes?.data ?? []);
  const currentDictation =
    dictationPool.length > 0
      ? dictationPool[dictIndex % dictationPool.length]
      : undefined;

  const handleRate = async (quality: 0 | 3 | 4 | 5) => {
    if (!currentCard) return;
    if (navigator.onLine && session?.accessToken) {
      try {
        await apiPost(
          "/srs/review",
          { vocabId: currentCard.vocabId, quality },
          session.accessToken,
        );
      } catch {
        enqueueSrsReview(currentCard.vocabId, quality);
      }
    } else {
      enqueueSrsReview(currentCard.vocabId, quality);
    }
    next();
  };

  const generateListenMutation = useMutation({
    mutationFn: () =>
      apiPost<AiListeningExercise>(
        "/ai/listening-generate",
        { level, topic: listenTopic },
        session?.accessToken,
      ),
    onSuccess: (r) => {
      setListenData(r.data);
      setListenAnswers({});
      setShowTranscript(false);
    },
  });

  const checkDictation = () => {
    const target = currentDictation?.exampleEn || currentDictation?.word || "";
    if (!target) return;
    const clean = (s: string) =>
      s.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
    const ok = clean(dictInput) === clean(target);
    setDictFeedback(
      ok
        ? "Chuẩn xác 100%! Khả năng nghe bắt âm cuối rất tốt."
        : `Đáp án chuẩn: "${target}"`,
    );
  };

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="FSRS-5 Memory · Cambridge Slate Teal"
        title="Phòng Flashcard FSRS · Dictation · AI IELTS Listening"
        subtitle="Thuật toán lặp lại ngắt quãng FSRS-5 hỗ trợ ôn ngoại tuyến PWA, luyện nghe chép chính tả 3 tốc độ và AI tự sinh bài nghe IELTS 100% tiếng Anh."
        sealText="SRS"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAccent(accent === "en-GB" ? "en-US" : "en-GB")}
          >
            Giọng đọc: {accent === "en-GB" ? "Anh-Anh (UK)" : "Anh-Mỹ (US)"}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "srs", label: "Flashcard FSRS-5", icon: Layers },
            { id: "audio", label: "Nghe & Chép chính tả", icon: Headphones },
            { id: "ai-listen", label: "AI IELTS Listening Studio", icon: Sparkles },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border-[1.5px] px-4 py-2 text-xs font-bold cursor-pointer",
                  tab === t.id
                    ? "border-[#1f5666] bg-[#1f5666] text-white"
                    : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
                )}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_IELTS_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer",
                level === lvl
                  ? "border-[#1b365d] bg-[#1b365d] text-white"
                  : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
              )}
            >
              {IELTS_LEVEL_INFO[lvl].shortLabel}
            </button>
          ))}
        </div>
      </div>

      {!session?.accessToken ? (
        <Card className="mx-auto max-w-xl">
          <CardContent className="space-y-3 py-8 text-center">
            <h3 className="font-editorial text-xl font-bold text-[#10223d]">
              Đăng nhập để kích hoạt lịch ôn FSRS & AI Listening
            </h3>
            <p className="text-xs text-[#556070]">
              Tiến độ thẻ FSRS, độ ổn định trí nhớ và bài nghe AI cá nhân hóa sẽ được đồng bộ trên mọi thiết bị.
            </p>
            <div className="pt-2">
              <Link href="/login">
                <Button>Đăng nhập ngay</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : tab === "srs" ? (
        isLoading ? (
          <div className="mx-auto h-72 max-w-xl animate-pulse rounded-2xl bg-[#efe7d6]" />
        ) : currentCard ? (
          <div className="mx-auto max-w-2xl space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-[#556070]">
              <span>
                Thẻ {index + 1} / {cards.length}
              </span>
              <Badge variant="teal">
                FSRS Stability: {(currentCard.stability ?? 1).toFixed(1)}d · Lapses: {currentCard.lapses}
              </Badge>
            </div>

            <Card
              onClick={flip}
              className="min-h-[290px] cursor-pointer border-b-[#1f5666] transition hover:border-[#1f5666]"
            >
              <CardContent className="flex min-h-[290px] flex-col items-center justify-center p-8 text-center">
                {!flipped ? (
                  <>
                    <Badge variant="navy">{currentCard.vocabulary.partOfSpeech}</Badge>
                    <h2 className="font-editorial mt-3 text-4xl font-bold text-[#10223d]">
                      {currentCard.vocabulary.word}
                    </h2>
                    <p className="font-ipa mt-2 text-base text-[#8b2635]">
                      {accent === "en-GB"
                        ? currentCard.vocabulary.phoneticUk
                        : currentCard.vocabulary.phoneticUs ||
                          currentCard.vocabulary.phoneticUk}
                    </p>
                    <div className="mt-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <SpeakButton text={currentCard.vocabulary.word} accent="en-GB" label="UK" />
                      <SpeakButton text={currentCard.vocabulary.word} accent="en-US" label="US" />
                    </div>
                    <p className="mt-6 text-xs text-[#7c8594]">
                      Chạm vào thẻ để lật xem nghĩa, Collocations & ví dụ
                    </p>
                  </>
                ) : (
                  <div className="w-full space-y-3 text-left">
                    <div className="flex items-center justify-between">
                      <span className="font-editorial text-2xl font-bold text-[#10223d]">
                        {currentCard.vocabulary.word}
                      </span>
                      <Badge variant="green">
                        {IELTS_LEVEL_INFO[currentCard.vocabulary.level].shortLabel}
                      </Badge>
                    </div>
                    <p className="text-lg font-bold text-[#1f4e3d]">
                      {currentCard.vocabulary.meaningVi}
                    </p>
                    {currentCard.vocabulary.collocations && (
                      <p className="rounded-xl bg-[#f7f4ec] p-3 text-xs">
                        <strong>Collocations:</strong> {currentCard.vocabulary.collocations}
                      </p>
                    )}
                    {currentCard.vocabulary.exampleEn && (
                      <div className="rounded-xl border border-[#e4dac5] bg-white p-3 text-xs">
                        <p className="font-semibold text-[#10223d]">
                          {currentCard.vocabulary.exampleEn}
                        </p>
                        <p className="mt-1 text-[#556070]">
                          {currentCard.vocabulary.exampleVi}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {flipped ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <Button variant="burgundy" onClick={() => void handleRate(0)}>
                  Quên (1 ngày)
                </Button>
                <Button variant="gold" onClick={() => void handleRate(3)}>
                  Khó (Sớm)
                </Button>
                <Button variant="emerald" onClick={() => void handleRate(4)}>
                  Nhớ tốt
                </Button>
                <Button variant="default" onClick={() => void handleRate(5)}>
                  Rất dễ
                </Button>
              </div>
            ) : (
              <Button className="w-full" size="lg" onClick={flip}>
                <RotateCw className="h-4 w-4" /> Lật thẻ xem đáp án
              </Button>
            )}
          </div>
        ) : (
          <Card className="mx-auto max-w-xl">
            <CardContent className="space-y-3 py-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#1f4e3d]" />
              <h3 className="font-editorial text-xl font-bold text-[#10223d]">
                Hoàn thành phiên ôn FSRS chặng {IELTS_LEVEL_INFO[level].shortLabel}!
              </h3>
              <p className="text-xs text-[#556070]">
                Bạn có thể đổi sang Band khác hoặc vào bài học để nạp thêm từ vựng mới.
              </p>
            </CardContent>
          </Card>
        )
      ) : tab === "audio" ? (
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Studio Nghe &amp; Chép Chính Tả (Dictation)</CardTitle>
              {dictationPool.length > 0 && (
                <Badge variant="teal">
                  Câu {(dictIndex % dictationPool.length) + 1} / {dictationPool.length} ·{" "}
                  {IELTS_LEVEL_INFO[level].shortLabel}
                </Badge>
              )}
            </div>
            <p className="text-xs text-[#556070]">
              Nghe câu ví dụ chuẩn IELTS ở tốc độ 0.75x / 1.0x / 1.15x và gõ chính xác từng từ.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {dictVocabLoading && !currentDictation ? (
              <div className="h-24 animate-pulse rounded-xl bg-[#efe7d6]" />
            ) : currentDictation ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {[0.75, 1, 1.15].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setDictRate(r)}
                      className={cn(
                        "rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer",
                        dictRate === r
                          ? "border-[#1b365d] bg-[#1b365d] text-white"
                          : "border-[#d5c7ad] bg-[#f7f4ec] text-[#556070]",
                      )}
                    >
                      {r}x
                    </button>
                  ))}
                  <SpeakButton
                    text={currentDictation.exampleEn || currentDictation.word}
                    accent={accent}
                    rate={dictRate}
                    label="Phát câu nghe"
                    size="md"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDictHint((v) => !v)}
                  >
                    {showDictHint ? "Ẩn gợi ý" : "Gợi ý nghĩa"}
                  </Button>
                </div>
                {showDictHint && (
                  <p className="rounded-xl border border-[#e4dac5] bg-[#faf7f0] px-3 py-2 text-xs text-[#556070]">
                    <strong>Từ khóa:</strong> {currentDictation.word} ({currentDictation.phoneticUk}) —{" "}
                    {currentDictation.exampleVi || currentDictation.meaningVi}
                  </p>
                )}
              </>
            ) : (
              <p className="rounded-xl bg-[#faf7f0] p-3 text-xs text-[#556070]">
                Không tải được câu ví dụ cho cấp độ này. Hãy thử đổi sang Band khác nhé.
              </p>
            )}
            <textarea
              rows={3}
              value={dictInput}
              onChange={(e) => setDictInput(e.target.value)}
              placeholder="Gõ lại câu tiếng Anh bạn vừa nghe được..."
              className="w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] p-3 text-sm focus:border-[#1b365d] focus:outline-none"
            />
            <div className="flex gap-2">
              <Button onClick={checkDictation} disabled={!currentDictation}>
                Kiểm tra chính tả
              </Button>
              <Button
                variant="outline"
                disabled={dictationPool.length === 0}
                onClick={() => {
                  setDictInput("");
                  setDictFeedback(null);
                  setShowDictHint(false);
                  setDictIndex((prev) => prev + 1);
                  if (cards.length > 0) next();
                }}
              >
                Câu tiếp theo
              </Button>
            </div>
            {dictFeedback && (
              <p className="rounded-xl bg-[#f7f4ec] p-3 text-xs font-semibold text-[#10223d]">
                {dictFeedback}
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="text-xs font-bold text-[#10223d]">
                  Chủ đề bài nghe IELTS (100% tiếng Anh)
                </label>
                <Input
                  value={listenTopic}
                  onChange={(e) => setListenTopic(e.target.value)}
                  className="mt-1"
                  placeholder="VD: Renewable Energy, University Library, Remote Work..."
                />
              </div>
              <Button
                variant="burgundy"
                disabled={generateListenMutation.isPending}
                onClick={() => generateListenMutation.mutate()}
              >
                {generateListenMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Sinh bài nghe IELTS {IELTS_LEVEL_INFO[level].shortLabel}
              </Button>
            </CardContent>
          </Card>

          {listenData && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Badge variant="teal">{IELTS_LEVEL_INFO[listenData.level].shortLabel}</Badge>
                    <CardTitle className="mt-1">{listenData.title}</CardTitle>
                  </div>
                  <div className="flex gap-2">
                    <SpeakButton
                      text={listenData.dialogue.map((d) => d.en).join(" ")}
                      accent={accent}
                      label="Nghe trọn hội thoại"
                      size="md"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowTranscript((v) => !v)}
                    >
                      {showTranscript ? "Ẩn Script" : "Hiện Script"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {showTranscript && (
                  <div className="space-y-2 rounded-2xl bg-[#faf7f0] p-4">
                    {listenData.dialogue.map((line, i) => (
                      <div key={i} className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <strong className="text-[#1b365d]">{line.speaker}:</strong>{" "}
                          <span className="font-medium text-[#162032]">{line.en}</span>
                          <p className="text-[#556070]">{line.vi}</p>
                        </div>
                        <SpeakButton
                          text={line.en}
                          accent={accent}
                          gender={line.gender}
                          size="xs"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-4">
                  {listenData.questions.map((q, qi) => {
                    const picked = listenAnswers[q.id];
                    return (
                      <div
                        key={q.id}
                        className="space-y-2 rounded-xl border border-[#e4dac5] bg-white p-4"
                      >
                        <p className="text-sm font-bold text-[#10223d]">
                          Q{qi + 1}. {q.prompt}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt) => {
                            const isRight = picked && opt === q.correctAnswer;
                            const isWrong = picked === opt && opt !== q.correctAnswer;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setListenAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                }
                                className={cn(
                                  "rounded-xl border px-3 py-2 text-left text-xs font-semibold cursor-pointer",
                                  !picked && "border-[#d5c7ad] hover:border-[#1b365d]",
                                  isRight && "border-[#1f4e3d] bg-[#1f4e3d]/15 text-[#1f4e3d]",
                                  isWrong && "border-[#8b2635] bg-[#8b2635]/12 text-[#8b2635]",
                                )}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {picked && (
                          <p className="text-xs text-[#556070]">💡 {q.explanation}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function FlashcardPage() {
  return (
    <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-[#efe7d6]" />}>
      <FlashcardStudioInner />
    </Suspense>
  );
}
