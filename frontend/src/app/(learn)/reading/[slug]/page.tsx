"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Quote } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api-client";
import { IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReadingPassageDetail } from "@/types";
import { cn } from "@/lib/utils";

interface SubmitResult {
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  results: {
    questionId: string;
    selectedIndex: number | null;
    correctIndex: number;
    isCorrect: boolean;
    explanationVi: string;
    evidenceQuote: string;
  }[];
}

export default function ReadingPassagePage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: session } = useSession();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showVi, setShowVi] = useState(false);

  const { data: res, isLoading } = useQuery({
    queryKey: ["reading-detail", slug],
    queryFn: () =>
      apiGet<ReadingPassageDetail>(`/reading/passages/${slug}`, session?.accessToken),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiPost<SubmitResult>(
        `/reading/passages/${slug}/submit`,
        { answers },
        session?.accessToken,
      ),
  });

  const passage = res?.data;
  const graded = submitMutation.data?.data;

  if (isLoading || !passage) {
    return <div className="h-96 animate-pulse rounded-2xl bg-[#efe7d6]" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/reading"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1b365d] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại Kho Reading
        </Link>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowVi((v) => !v)}
        >
          {showVi ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showVi ? "Ẩn bản dịch song ngữ" : "Hiện bản dịch từng đoạn"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Academic Passage Column */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">{IELTS_LEVEL_INFO[passage.level].shortLabel}</Badge>
              <Badge variant="outline">{passage.topic}</Badge>
              <Badge variant="default">{passage.wordCount} từ</Badge>
            </div>
            <CardTitle className="mt-1 text-2xl">{passage.title}</CardTitle>
            <p className="text-xs font-medium text-[#556070]">{passage.titleVi}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            {passage.paragraphsEn.map((para, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-2xl border border-[#e8dec9] bg-[#faf7f0] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-editorial text-base leading-relaxed text-[#10223d]">
                    {para}
                  </p>
                  <SpeakButton text={para} accent="en-GB" size="xs" />
                </div>
                {(showVi || graded) && passage.paragraphsVi[idx] && (
                  <p className="border-t border-[#e4dac5] pt-2 text-xs leading-relaxed text-[#556070]">
                    {passage.paragraphsVi[idx]}
                  </p>
                )}
              </div>
            ))}

            {/* Vocab Notes */}
            <div className="space-y-2 border-t border-[#e4dac5] pt-4">
              <h4 className="text-xs font-bold tracking-wider text-[#8b2635] uppercase">
                Từ vựng học thuật nổi bật trong bài
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {passage.vocabNotes.map((v) => (
                  <div
                    key={v.word}
                    className="flex items-center justify-between rounded-xl border border-[#e4dac5] bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <strong className="text-[#10223d]">{v.word}</strong>{" "}
                      <span className="font-ipa text-[#8b2635]">{v.phonetic}</span>
                      <div className="text-[#556070]">{v.meaning}</div>
                    </div>
                    <SpeakButton text={v.word} size="xs" />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Questions Column */}
        <div className="space-y-4">
          {graded && (
            <Card className="border-2 border-[#1f4e3d] bg-[#1f4e3d]/8">
              <CardContent className="flex items-center justify-between pt-5">
                <div>
                  <p className="text-xs font-bold text-[#1f4e3d] uppercase">
                    Kết quả bài đọc
                  </p>
                  <p className="font-editorial text-2xl font-bold text-[#10223d]">
                    {graded.correctCount}/{graded.totalQuestions} câu đúng ({graded.score}%)
                  </p>
                </div>
                <CheckCircle2 className="h-9 w-9 text-[#1f4e3d]" />
              </CardContent>
            </Card>
          )}

          {passage.questions.map((q, idx) => {
            const g = graded?.results.find((r) => r.questionId === q.id);
            return (
              <Card key={q.id}>
                <CardContent className="space-y-3 pt-5">
                  <Badge variant="navy">Question {idx + 1}</Badge>
                  <p className="text-sm font-bold text-[#10223d]">{q.questionEn}</p>
                  <p className="text-xs text-[#556070]">{q.questionVi}</p>
                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const picked = answers[q.id] === optIdx;
                      const isRight = g && g.correctIndex === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={Boolean(graded)}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                          }
                          className={cn(
                            "w-full rounded-xl border-[1.5px] px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer",
                            !g &&
                              (picked
                                ? "border-[#1b365d] bg-[#1b365d]/10 text-[#1b365d]"
                                : "border-[#d5c7ad] bg-[#fffdf8] hover:border-[#1b365d]"),
                            isRight && "border-[#1f4e3d] bg-[#1f4e3d]/15 text-[#1f4e3d]",
                            g &&
                              picked &&
                              !g.isCorrect &&
                              "border-[#8b2635] bg-[#8b2635]/12 text-[#8b2635]",
                          )}
                        >
                          {String.fromCharCode(65 + optIdx)}. {opt}
                        </button>
                      );
                    })}
                  </div>
                  {g && (
                    <div className="space-y-2 rounded-xl bg-[#faf7f0] p-3 text-xs">
                      <p className="font-semibold text-[#162032]">{g.explanationVi}</p>
                      <p className="flex items-start gap-1.5 rounded-lg bg-[#fffdf8] p-2 font-editorial text-[#1f5666] italic">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        “{g.evidenceQuote}”
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {!graded && (
            <Button
              variant="emerald"
              size="lg"
              className="w-full"
              disabled={
                submitMutation.isPending ||
                Object.keys(answers).length < passage.questions.length
              }
              onClick={() => submitMutation.mutate()}
            >
              Chấm điểm & Hiện trích dẫn bằng chứng (Evidence Quote)
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
