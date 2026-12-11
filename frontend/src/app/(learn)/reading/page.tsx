"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpenCheck, CheckCircle2, Clock, Languages } from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type {
  IeltsLevel,
  ReadingPassageSummary,
  TranslationSetSummary,
} from "@/types";
import { cn } from "@/lib/utils";

export default function ReadingHubPage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<"reading" | "translate">("reading");
  const [level, setLevel] = useState<IeltsLevel | "ALL">("ALL");

  const { data: readingRes } = useQuery({
    queryKey: ["reading-passages", level],
    queryFn: () => {
      const qs = level !== "ALL" ? `?level=${level}` : "";
      return apiGet<{
        items: ReadingPassageSummary[];
      }>(`/reading/passages${qs}`, session?.accessToken);
    },
  });

  const { data: translateRes } = useQuery({
    queryKey: ["translation-sets", level],
    queryFn: () => {
      const qs = level !== "ALL" ? `?level=${level}` : "";
      return apiGet<TranslationSetSummary[]>(
        `/reading/translations${qs}`,
        session?.accessToken,
      );
    },
  });

  const passages = readingRes?.data?.items ?? [];
  const translationSets = translateRes?.data ?? [];

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="IELTS Academic Reading & Paraphrase Translation"
        title="Phòng Luyện Đọc hiểu Academic & Dịch Việt → Anh"
        subtitle="Rèn kỹ năng tìm trích dẫn bằng chứng (Evidence Quote) chuẩn IELTS Reading và chuyển ý tiếng Việt sang câu tiếng Anh Band 6.5–8.5 chấm tự động."
        sealText="RD"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("reading")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border-[1.5px] px-4 py-2 text-xs font-bold cursor-pointer",
              tab === "reading"
                ? "border-[#1f5666] bg-[#1f5666] text-white"
                : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
            )}
          >
            <BookOpenCheck className="h-4 w-4" /> Đọc hiểu IELTS ({passages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("translate")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border-[1.5px] px-4 py-2 text-xs font-bold cursor-pointer",
              tab === "translate"
                ? "border-[#1b365d] bg-[#1b365d] text-white"
                : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
            )}
          >
            <Languages className="h-4 w-4" /> Dịch & Paraphrase Việt → Anh ({translationSets.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setLevel("ALL")}
            className={cn(
              "rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer",
              level === "ALL"
                ? "border-[#1b365d] bg-[#1b365d] text-white"
                : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
            )}
          >
            Tất cả
          </button>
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

      {tab === "reading" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {passages.map((p) => (
            <Link key={p.id} href={`/reading/${p.slug}`}>
              <Card className="h-full border-b-[#1f5666] hover:border-[#1f5666]">
                <CardContent className="flex h-full flex-col justify-between pt-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="teal">
                        {IELTS_LEVEL_INFO[p.level].shortLabel}
                      </Badge>
                      <Badge variant="outline">{p.topic}</Badge>
                    </div>
                    <h3 className="font-editorial mt-2.5 text-lg font-bold text-[#10223d]">
                      {p.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#556070]">{p.titleVi}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#e8dec9] pt-3 text-xs font-semibold text-[#556070]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {p.estimatedMinutes}p · {p.wordCount} từ
                    </span>
                    {p.userProgress?.completed ? (
                      <span className="inline-flex items-center gap-1 text-[#1f4e3d]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {p.userProgress.bestScore}%
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#1f5666]">
                        Đọc ngay <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {translationSets.map((s) => (
            <Link key={s.id} href={`/reading/translate/${s.slug}`}>
              <Card className="h-full border-b-[#1b365d] hover:border-[#1b365d]">
                <CardContent className="flex h-full flex-col justify-between pt-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="navy">{IELTS_LEVEL_INFO[s.level].shortLabel}</Badge>
                      <Badge variant="gold">{s.topic}</Badge>
                    </div>
                    <h3 className="font-editorial mt-2.5 text-lg font-bold text-[#10223d]">
                      {s.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#556070]">
                      {s.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#e8dec9] pt-3 text-xs font-semibold">
                    <span className="text-[#556070]">
                      Hoàn thành: {s.completedItems}/{s.totalItems} câu
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#1b365d]">
                      Luyện dịch <ArrowRight className="h-3.5 w-3.5" />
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
