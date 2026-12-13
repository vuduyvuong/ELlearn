"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Sparkles, Trophy, XCircle } from "lucide-react";
import { apiPost } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { IeltsLevel } from "@/types";
import { cn } from "@/lib/utils";

interface AdaptiveQ {
  id: string;
  prompt: string;
  promptContext: string | null;
  options: string[];
  tier: 1 | 2 | 3;
  categoryLabel: string;
}

interface AdaptiveSummary {
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  estimatedBand: number;
  estimatedPassProbability: number;
  readinessVerdictVi: string;
  tierStats: { tier: number; label: string; total: number; correct: number }[];
  weakAreas: string[];
}

export default function AdaptiveQuizPage() {
  const params = useParams<{ level: string }>();
  const raw = (params.level || "BAND_6").toUpperCase() as IeltsLevel;
  const level: IeltsLevel = ALL_IELTS_LEVELS.includes(raw) ? raw : "BAND_6";
  const { data: session } = useSession();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState<AdaptiveQ | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(12);
  const [theta, setTheta] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    correctAnswer: string;
    explanation: string | null;
  } | null>(null);
  const [summary, setSummary] = useState<AdaptiveSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const startExam = async () => {
    setLoading(true);
    setSummary(null);
    setLastFeedback(null);
    try {
      const r = await apiPost<{
        sessionId: string;
        totalQuestions: number;
        estimatedTheta: number;
        question: AdaptiveQ;
      }>(
        "/tests/adaptive/start",
        { level, questionCount: 10 },
        session?.accessToken,
      );
      setSessionId(r.data.sessionId);
      setTotalQuestions(r.data.totalQuestions);
      setTheta(r.data.estimatedTheta);
      setAnsweredCount(0);
      setQuestion(r.data.question);
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (selected: string) => {
    if (!sessionId || !question || loading) return;
    setLoading(true);
    try {
      const r = await apiPost<{
        finished: boolean;
        answeredCount: number;
        totalQuestions: number;
        estimatedTheta: number;
        lastResult?: {
          isCorrect: boolean;
          correctAnswer: string;
          explanation: string | null;
        };
        nextQuestion: AdaptiveQ | null;
        scorePercent?: number;
        correctCount?: number;
        estimatedBand?: number;
        estimatedPassProbability?: number;
        readinessVerdictVi?: string;
        tierStats?: { tier: number; label: string; total: number; correct: number }[];
        weakAreas?: string[];
      }>(
        "/tests/adaptive/answer",
        { sessionId, questionId: question.id, selected },
        session?.accessToken,
      );
      setAnsweredCount(r.data.answeredCount);
      setTheta(r.data.estimatedTheta);
      if (r.data.lastResult) setLastFeedback(r.data.lastResult);

      if (r.data.finished) {
        setQuestion(null);
        setSummary({
          scorePercent: r.data.scorePercent ?? 0,
          correctCount: r.data.correctCount ?? 0,
          totalQuestions: r.data.totalQuestions,
          estimatedBand: r.data.estimatedBand ?? 5.5,
          estimatedPassProbability: r.data.estimatedPassProbability ?? 50,
          readinessVerdictVi: r.data.readinessVerdictVi ?? "",
          tierStats: r.data.tierStats ?? [],
          weakAreas: r.data.weakAreas ?? [],
        });
      } else {
        setQuestion(r.data.nextQuestion);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/ielts/${level}`}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1b365d] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Về trung tâm luyện đề {IELTS_LEVEL_INFO[level].shortLabel}
      </Link>

      <EditorialSectionHeader
        eyebrow="3-Tier Adaptive IELTS Assessment"
        title={`Đề thi Thích ứng Adaptive — ${IELTS_LEVEL_INFO[level].titleVi}`}
        subtitle="Hệ thống tự động nâng/hạ độ khó theo năng lực thực (chỉ số θ) sau từng câu trả lời và dự báo Band điểm IELTS."
        sealText="CAT"
      />

      {!question && !summary && (
        <Card>
          <CardContent className="space-y-4 py-8 text-center">
            <Sparkles className="mx-auto h-10 w-10 text-[#8b2635]" />
            <h3 className="font-editorial text-xl font-bold text-[#10223d]">
              Sẵn sàng đo năng lực {IELTS_LEVEL_INFO[level].shortLabel}?
            </h3>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-[#556070]">
              10 câu hỏi thích ứng 3 tầng (Từ vựng nền tảng → Ngữ pháp IELTS → Tổng hợp phòng thi) chỉ mất 5 phút.
            </p>
            <Button variant="burgundy" size="lg" disabled={loading} onClick={() => void startExam()}>
              {loading ? "Đang khởi tạo..." : "Bắt đầu bài thi Adaptive"}
            </Button>
          </CardContent>
        </Card>
      )}

      {lastFeedback && question && (
        <div
          className={cn(
            "flex items-start gap-2 rounded-xl border p-3.5 text-xs",
            lastFeedback.isCorrect
              ? "border-[#1f4e3d]/40 bg-[#1f4e3d]/10 text-[#1f4e3d]"
              : "border-[#8b2635]/40 bg-[#8b2635]/10 text-[#8b2635]",
          )}
        >
          {lastFeedback.isCorrect ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div>
            <strong>
              Câu trước: {lastFeedback.isCorrect ? "Chính xác!" : `Đáp án đúng là "${lastFeedback.correctAnswer}".`}
            </strong>{" "}
            {lastFeedback.explanation}
          </div>
        </div>
      )}

      {question && (
        <Card className="border-b-[#8b2635]">
          <CardContent className="space-y-5 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="navy">
                  Câu {answeredCount + 1} / {totalQuestions}
                </Badge>
                <Badge variant="gold">Tier {question.tier} · {question.categoryLabel}</Badge>
              </div>
              <span className="font-ipa text-xs font-bold text-[#1f5666]">
                θ = {theta.toFixed(2)}
              </span>
            </div>

            {question.promptContext && (
              <p className="rounded-xl bg-[#f7f4ec] px-3 py-2 text-xs text-[#556070] italic">
                {question.promptContext}
              </p>
            )}
            <p className="font-editorial text-lg font-bold text-[#10223d]">
              {question.prompt}
            </p>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {question.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={loading}
                  onClick={() => void submitAnswer(opt)}
                  className="rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] p-3.5 text-left text-xs font-semibold transition hover:border-[#1b365d] hover:bg-[#f2ece0] cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {summary && (
        <Card className="border-2 border-[#1f4e3d]">
          <CardContent className="space-y-5 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge variant="green">Hoàn tất đánh giá Adaptive</Badge>
                <h3 className="font-editorial mt-2 text-2xl font-bold text-[#10223d]">
                  Ước tính IELTS Band {summary.estimatedBand} · Xác suất đạt {summary.estimatedPassProbability}%
                </h3>
                <p className="mt-1 text-sm text-[#556070]">
                  {summary.readinessVerdictVi}
                </p>
              </div>
              <Trophy className="h-12 w-12 text-[#a67c2e]" />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {summary.tierStats.map((t) => (
                <div
                  key={t.tier}
                  className="rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-3.5 text-xs"
                >
                  <p className="font-bold text-[#10223d]">{t.label}</p>
                  {t.total === 0 ? (
                    <p className="mt-1 text-sm font-semibold text-[#556070]">
                      Chưa cần kiểm tra (0 câu)
                    </p>
                  ) : (
                    <p className="mt-1 text-lg font-bold text-[#1b365d]">
                      {t.correct} / {t.total} đúng
                    </p>
                  )}
                </div>
              ))}
            </div>

            {summary.weakAreas.length > 0 && (
              <div className="rounded-xl bg-[#8b2635]/8 p-3.5 text-xs text-[#8b2635]">
                <strong>Khu vực cần củng cố:</strong> {summary.weakAreas.join(" · ")}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button variant="burgundy" onClick={() => void startExam()}>
                Làm lại phiên Adaptive mới
              </Button>
              <Link href="/dashboard">
                <Button variant="outline">Về Dashboard cá nhân</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
