"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Trophy, XCircle } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api-client";
import { IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TestDetail, TestGradeResult } from "@/types";
import { cn } from "@/lib/utils";

export default function QuizRunnerPage() {
  const { testId } = useParams<{ testId: string }>();
  const { data: session } = useSession();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startedAt] = useState(() => new Date().toISOString());

  const { data: res, isLoading } = useQuery({
    queryKey: ["quiz-detail", testId],
    queryFn: () => apiGet<TestDetail>(`/tests/${testId}`, session?.accessToken),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiPost<TestGradeResult>(
        `/tests/${testId}/attempt`,
        { answers, startedAt },
        session?.accessToken,
      ),
  });

  const test = res?.data;
  const graded = submitMutation.data?.data;

  if (isLoading || !test) {
    return <div className="h-96 animate-pulse rounded-2xl bg-[#efe7d6]" />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={`/ielts/${test.level}`}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1b365d] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Quay lại kho đề {IELTS_LEVEL_INFO[test.level].shortLabel}
      </Link>

      <Card className="bg-gradient-to-r from-[#1b365d] to-[#132847] text-white">
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Badge variant="hero-gold">{IELTS_LEVEL_INFO[test.level].shortLabel}</Badge>
            <Badge variant="default">{test.questions.length} câu hỏi</Badge>
          </div>
          <CardTitle className="mt-1 text-2xl text-white">{test.title}</CardTitle>
          {test.description && (
            <p className="text-xs text-white/80">{test.description}</p>
          )}
        </CardHeader>
      </Card>

      {graded && (
        <Card className="border-2 border-[#1f4e3d] bg-[#1f4e3d]/8">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
            <div>
              <p className="text-xs font-bold text-[#1f4e3d] uppercase">
                Kết quả chấm điểm tự động
              </p>
              <h3 className="font-editorial mt-1 text-2xl font-bold text-[#10223d]">
                {graded.correctCount}/{graded.totalQuestions} câu đúng · {graded.score}%
                {graded.estimatedBand ? ` · Ước tính IELTS Band ${graded.estimatedBand}` : ""}
              </h3>
            </div>
            <Trophy className="h-10 w-10 text-[#a67c2e]" />
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {test.questions.map((q, i) => {
          const r = graded?.results.find((item) => item.questionId === q.id);
          return (
            <Card key={q.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="navy">Câu {i + 1}</Badge>
                  {q.promptContext && (
                    <span className="text-xs text-[#556070] italic">
                      {q.promptContext}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#10223d]">{q.prompt}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const picked = answers[q.id] === opt;
                    const isRight = r && opt === r.correctAnswer;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(graded)}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                        }
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl border-[1.5px] px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer",
                          !r &&
                            (picked
                              ? "border-[#1b365d] bg-[#1b365d]/12 text-[#1b365d]"
                              : "border-[#d5c7ad] bg-[#fffdf8] hover:border-[#1b365d]"),
                          r && !isRight && !picked && "border-[#e4dac5] bg-[#faf7f0] text-[#556070]",
                          isRight && "border-[#1f4e3d] bg-[#1f4e3d]/15 text-[#1f4e3d]",
                          r &&
                            picked &&
                            !r.isCorrect &&
                            "border-[#8b2635] bg-[#8b2635]/12 text-[#8b2635]",
                        )}
                      >
                        <span>{opt}</span>
                        {r && isRight && (
                          <span className="shrink-0 rounded-full bg-[#1f4e3d] px-2 py-0.5 text-[10px] font-bold text-[#fffdf8]">
                            {picked ? "Bạn chọn · Đúng" : "Đáp án đúng"}
                          </span>
                        )}
                        {r && picked && !r.isCorrect && (
                          <span className="shrink-0 rounded-full bg-[#8b2635] px-2 py-0.5 text-[10px] font-bold text-[#fffdf8]">
                            Bạn chọn
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {r && (
                  <div
                    className={cn(
                      "flex items-start gap-2 rounded-xl p-3 text-xs",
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
                        {r.isCorrect
                          ? "Chính xác! "
                          : !r.selected
                            ? `Bạn chưa chọn đáp án — Đáp án đúng: ${r.correctAnswer}. `
                            : `Bạn chọn "${r.selected}" — Đáp án đúng: ${r.correctAnswer}. `}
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

      {!graded && (
        <div className="flex flex-col items-center gap-2">
          {!session?.accessToken && (
            <p className="text-xs text-[#8b2635]">
              Vui lòng{" "}
              <Link href="/login" className="font-bold underline">
                đăng nhập
              </Link>{" "}
              để nộp bài và lưu điểm vào biểu đồ tiến độ.
            </p>
          )}
          <Button
            size="lg"
            variant="emerald"
            className="w-full"
            disabled={!session?.accessToken || submitMutation.isPending}
            onClick={() => submitMutation.mutate()}
          >
            {submitMutation.isPending
              ? "Đang chấm bài..."
              : `Nộp bài & Chấm điểm ngay (${Object.keys(answers).length}/${test.questions.length} câu đã chọn)`}
          </Button>
        </div>
      )}
    </div>
  );
}
