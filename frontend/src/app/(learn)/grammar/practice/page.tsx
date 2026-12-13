"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { GrammarExercise, IeltsLevel } from "@/types";
import { cn } from "@/lib/utils";

function GrammarPracticeInner() {
  const searchParams = useSearchParams();
  const grammarId = searchParams.get("grammarId") ?? undefined;
  const [level, setLevel] = useState<IeltsLevel | "ALL">("ALL");
  const [results, setResults] = useState<
    Record<
      string,
      { isCorrect: boolean; selected: string; correctAnswer: string; explanation: string }
    >
  >({});

  const { data: res, isLoading } = useQuery({
    queryKey: ["grammar-exercises", level, grammarId],
    queryFn: () => {
      const qs = new URLSearchParams({
        limit: grammarId ? "30" : level === "ALL" ? "150" : "50",
      });
      if (grammarId) qs.set("grammarId", grammarId);
      else if (level !== "ALL") qs.set("level", level);
      return apiGet<GrammarExercise[]>(`/grammar/exercises?${qs.toString()}`);
    },
  });

  const exercises = res?.data ?? [];
  const exerciseIdSet = new Set(exercises.map((e) => e.id));
  const visibleResults = Object.entries(results).filter(([id]) =>
    exerciseIdSet.has(id),
  );
  const answeredCount = visibleResults.length;
  const correctCount = visibleResults.filter(([, r]) => r.isCorrect).length;

  const pickOption = async (exId: string, option: string) => {
    try {
      const r = await apiPost<{
        isCorrect: boolean;
        selected: string;
        correctAnswer: string;
        explanation: string;
      }>(`/grammar/exercises/${exId}/check`, { answer: option });
      setResults((prev) => ({ ...prev, [exId]: r.data }));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Interactive IELTS Grammar Drills"
        title="Phòng luyện Bài tập Ngữ pháp IELTS"
        subtitle="Tự động chấm đáp án ngay lập tức kèm giải thích bẫy ngữ pháp chi tiết bằng tiếng Việt."
        action={
          <Link href="/grammar">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" /> Về kho Ngữ pháp
            </Button>
          </Link>
        }
      />

      {!grammarId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d5c7ad] bg-[#fffdf8] p-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setLevel("ALL")}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer",
                level === "ALL"
                  ? "border-[#a67c2e] bg-[#a67c2e] text-white"
                  : "border-[#d5c7ad] bg-[#f7f4ec] text-[#556070]",
              )}
            >
              Tất cả Band
            </button>
            {ALL_IELTS_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer",
                  level === lvl
                    ? "border-[#a67c2e] bg-[#a67c2e] text-white"
                    : "border-[#d5c7ad] bg-[#f7f4ec] text-[#556070]",
                )}
              >
                {IELTS_LEVEL_INFO[lvl].shortLabel}
              </button>
            ))}
          </div>
          <Badge variant="green">
            Đã làm: {answeredCount}/{exercises.length} · Đúng: {correctCount}
          </Badge>
        </div>
      )}

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-[#efe7d6]" />
      ) : (
        <div className="space-y-4">
          {exercises.map((ex, i) => {
            const r = results[ex.id];
            return (
              <Card key={ex.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="navy">Câu #{i + 1}</Badge>
                      {ex.grammar && (
                        <Badge variant="gold">
                          {IELTS_LEVEL_INFO[ex.grammar.level].shortLabel} · {ex.grammar.pattern}
                        </Badge>
                      )}
                    </div>
                    {ex.hint && (
                      <span className="text-[11px] text-[#556070]">Gợi ý: {ex.hint}</span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#10223d]">{ex.prompt}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ex.options.map((opt) => {
                      const isRight = r && opt === r.correctAnswer;
                      const picked = r?.selected === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => void pickOption(ex.id, opt)}
                          className={cn(
                            "rounded-xl border-[1.5px] px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer",
                            !r && "border-[#d5c7ad] bg-[#fffdf8] hover:border-[#1b365d]",
                            isRight && "border-[#1f4e3d] bg-[#1f4e3d]/12 text-[#1f4e3d]",
                            r && picked && !r.isCorrect && "border-[#8b2635] bg-[#8b2635]/10 text-[#8b2635]",
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {r && (
                    <div
                      className={cn(
                        "flex items-start gap-2 rounded-xl p-3 text-xs leading-relaxed",
                        r.isCorrect
                          ? "bg-[#1f4e3d]/10 text-[#1f4e3d]"
                          : "bg-[#8b2635]/10 text-[#8b2635]",
                      )}
                    >
                      {r.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <div>
                        <strong>
                          {r.isCorrect ? "Chính xác! " : `Đáp án đúng: ${r.correctAnswer}. `}
                        </strong>
                        {r.explanation}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function GrammarPracticePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[#efe7d6]" />}>
      <GrammarPracticeInner />
    </Suspense>
  );
}
