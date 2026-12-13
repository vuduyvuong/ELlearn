"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, PenLine, Search } from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Grammar, IeltsLevel } from "@/types";
import { cn } from "@/lib/utils";

export default function GrammarPage() {
  const [level, setLevel] = useState<IeltsLevel | "ALL">("ALL");
  const [q, setQ] = useState("");

  const { data: res, isLoading } = useQuery({
    queryKey: ["grammar-list", level, q],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: "60" });
      if (level !== "ALL") qs.set("level", level);
      if (q.trim()) qs.set("q", q.trim());
      return apiGet<Grammar[]>(`/grammar?${qs.toString()}`);
    },
  });

  const items = res?.data ?? [];

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Grammatical Range & Accuracy · Antique Brass Gold"
        title="Ngữ pháp IELTS 4 tầng Chuyên sâu"
        subtitle="Mổ xẻ mọi cấu trúc từ Foundation đến Đảo ngữ Band 8.5 theo 4 lớp: Bản chất IELTS · Công thức · Nâng Band · Bẫy hay mất điểm."
        sealText="GR"
        action={
          <Link href="/grammar/practice">
            <Button variant="gold" size="sm">
              <PenLine className="h-4 w-4" /> Luyện 150 bài tập ngữ pháp
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-[#d5c7ad] bg-[#fffdf8] p-4 lg:flex-row lg:items-center lg:justify-between">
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
                  ? "border-[#a67c2e] bg-[#a67c2e] text-white"
                  : "border-[#d5c7ad] bg-[#f7f4ec] text-[#556070]",
              )}
            >
              {IELTS_LEVEL_INFO[lvl].shortLabel}
            </button>
          ))}
        </div>
        <div className="relative min-w-[240px]">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7c8594]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm mẫu câu (Inversion, Passive, Albeit...)"
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-[#efe7d6]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="font-editorial text-lg font-bold text-[#10223d]">
              Không tìm thấy mẫu ngữ pháp phù hợp{q.trim() ? ` với "${q.trim()}"` : ""}
            </p>
            <p className="text-xs text-[#556070]">
              Thử đổi sang bộ lọc &ldquo;Tất cả&rdquo; hoặc xóa từ khóa tìm kiếm.
            </p>
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQ("");
                  setLevel("ALL");
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((g) => (
            <Card key={g.id} className="border-b-[#a67c2e]">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="gold">{IELTS_LEVEL_INFO[g.level].shortLabel}</Badge>
                    <Badge variant="navy">
                      {g.difficulty === 3
                        ? "Ăn điểm Band cao"
                        : g.difficulty === 2
                          ? "Ứng dụng IELTS"
                          : "Nền tảng"}
                    </Badge>
                    {g.lesson && (
                      <Link
                        href={`/lessons/${g.lesson.slug}`}
                        className="text-xs font-bold text-[#1b365d] underline"
                      >
                        {g.lesson.title}
                      </Link>
                    )}
                  </div>
                  <Link href={`/grammar/practice?grammarId=${g.id}`}>
                    <Button variant="outline" size="sm">
                      Làm {g._count?.exercises ?? 0} bài tập
                    </Button>
                  </Link>
                </div>
                <CardTitle className="mt-1">{g.pattern}</CardTitle>
                <p className="text-sm font-semibold text-[#1f4e3d]">{g.meaningVi}</p>
                {g.structure && (
                  <p className="font-ipa mt-1 inline-block rounded-lg bg-[#f7f4ec] px-3 py-1.5 text-xs font-semibold text-[#1b365d]">
                    {g.structure}
                  </p>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-4 text-xs leading-relaxed whitespace-pre-line text-[#162032] sm:text-sm">
                  {g.explanation}
                </div>
                {g.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#e4dac5] bg-white p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#10223d]">{ex.en}</p>
                      <p className="mt-0.5 text-xs text-[#556070]">{ex.vi}</p>
                    </div>
                    <SpeakButton text={ex.en} accent="en-GB" size="xs" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
