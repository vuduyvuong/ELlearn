"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Clock,
  Sparkles,
  Target,
} from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { IeltsLevel, IeltsReadinessSummary, TestSummary } from "@/types";
import { cn } from "@/lib/utils";

export default function IeltsLevelHubPage() {
  const params = useParams<{ level: string }>();
  const rawLevel = (params.level || "BAND_6").toUpperCase() as IeltsLevel;
  const level: IeltsLevel = ALL_IELTS_LEVELS.includes(rawLevel)
    ? rawLevel
    : "BAND_6";
  const { data: session } = useSession();

  const { data: readinessRes } = useQuery({
    queryKey: ["ielts-readiness", level],
    queryFn: () =>
      apiGet<IeltsReadinessSummary>(
        `/tests/readiness/${level}`,
        session?.accessToken,
      ),
  });

  const { data: testsRes, isLoading } = useQuery({
    queryKey: ["ielts-tests", level],
    queryFn: () => apiGet<TestSummary[]>(`/tests?level=${level}`),
  });

  const meta = IELTS_LEVEL_INFO[level];
  const readiness = readinessRes?.data;
  const tests = testsRes?.data ?? [];

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow={`IELTS Exam Arena · ${meta.bandRange}`}
        title={`Luyện thi ${meta.titleVi} & Dự báo Band`}
        subtitle={meta.subtitleVi}
        sealText={meta.sealMark}
        action={
          <Link href={`/quiz/adaptive/${level}`}>
            <Button variant="burgundy">
              <Sparkles className="h-4 w-4" /> Thi Thích ứng Adaptive
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {ALL_IELTS_LEVELS.map((lvl) => (
          <Link
            key={lvl}
            href={`/ielts/${lvl}`}
            className={cn(
              "rounded-xl border px-3.5 py-1.5 text-xs font-bold transition",
              lvl === level
                ? "border-[#1b365d] bg-[#1b365d] text-white"
                : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070] hover:bg-[#f2ece0]",
            )}
          >
            {IELTS_LEVEL_INFO[lvl].shortLabel}
          </Link>
        ))}
      </div>

      {/* Readiness Card */}
      {readiness && (
        <Card className="border-2 border-[#1b365d]/30 bg-gradient-to-r from-[#fffdf8] to-[#f2ece0]">
          <CardContent className="grid gap-5 pt-6 md:grid-cols-[1fr_auto] md:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="navy">
                  <Target className="h-3 w-3" /> Dự báo Sẵn sàng {meta.shortLabel}
                </Badge>
                <Badge variant="burgundy">
                  Ước tính hiện tại: Band {readiness.estimatedBand}
                </Badge>
              </div>
              <h3 className="font-editorial text-xl font-bold text-[#10223d]">
                Độ sẵn sàng: {readiness.readinessScore}% · Xác suất đạt mục tiêu:{" "}
                {readiness.estimatedPassProbability}%
              </h3>
              <p className="text-xs leading-relaxed text-[#556070]">
                {readiness.adviceVi}
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-[#162032]">
                <span>
                  Bài học: {readiness.breakdown.completedLessons}/
                  {readiness.breakdown.totalLessons}
                </span>
                <span>
                  Từ vựng FSRS: {readiness.breakdown.masteredVocab}/
                  {readiness.breakdown.totalVocab}
                </span>
                <span>Điểm Quiz TB: {readiness.breakdown.quizAvg}%</span>
              </div>
            </div>
            <Link href={`/quiz/adaptive/${level}`}>
              <Button size="lg">
                Đo Band bằng Đề Adaptive <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Tests List */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-[#efe7d6]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tests.map((t) => (
            <Link key={t.id} href={`/quiz/${t.id}`}>
              <Card className="h-full hover:border-[#1b365d]">
                <CardContent className="flex h-full flex-col justify-between pt-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={t.type === "MOCK_IELTS" ? "burgundy" : "navy"}>
                        {t.type === "MOCK_IELTS" ? "Full Band Mock" : "Unit Quiz"}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#556070]">
                        <Clock className="h-3.5 w-3.5" /> {Math.round(t.timeLimit / 60)}p
                      </span>
                    </div>
                    <h3 className="font-editorial mt-2.5 text-base font-bold text-[#10223d]">
                      {t.title}
                    </h3>
                    {t.description && (
                      <p className="mt-1 text-xs text-[#556070]">{t.description}</p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#e8dec9] pt-3 text-xs font-bold">
                    <span className="text-[#556070]">
                      {t._count.questions} câu hỏi
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#1b365d]">
                      Làm bài <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
