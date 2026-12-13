"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api-client";
import { IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TranslationSetDetail } from "@/types";
import { cn } from "@/lib/utils";

interface CheckResult {
  score: number;
  passed: boolean;
  status: string;
  matchedTokens: string[];
  missingTokens: string[];
  feedbackVi: string;
  sampleAnswers: { en: string; bandNote?: string }[];
  breakdown: { chunk: string; role: string; explanationVi: string }[];
  explanationVi: string;
}

export default function TranslationStudioPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: session } = useSession();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, CheckResult>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);

  const { data: res, isLoading } = useQuery({
    queryKey: ["translation-detail", slug],
    queryFn: () =>
      apiGet<TranslationSetDetail>(
        `/reading/translations/${slug}`,
        session?.accessToken,
      ),
  });

  const setData = res?.data;

  const handleCheck = async (itemId: string) => {
    const userAnswer = (inputs[itemId] ?? "").trim();
    if (!userAnswer) return;
    setCheckingId(itemId);
    try {
      const r = await apiPost<CheckResult>(
        `/reading/translations/items/${itemId}/check`,
        { userAnswer },
        session?.accessToken,
      );
      setResults((prev) => ({ ...prev, [itemId]: r.data }));
    } finally {
      setCheckingId(null);
    }
  };

  if (isLoading || !setData) {
    return <div className="h-96 animate-pulse rounded-2xl bg-[#efe7d6]" />;
  }

  return (
    <div className="space-y-6">
      <Link
        href="/reading"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1b365d] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Quay lại Phòng Đọc & Dịch
      </Link>

      <Card className="bg-gradient-to-r from-[#1b365d] to-[#132847] text-[#fffdf8]">
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Badge variant="hero-gold">{IELTS_LEVEL_INFO[setData.level].shortLabel}</Badge>
            <Badge variant="default">{setData.topic}</Badge>
          </div>
          <CardTitle className="mt-1 text-2xl text-white">{setData.title}</CardTitle>
          <p className="text-xs text-white/85">{setData.description}</p>
        </CardHeader>
      </Card>

      <div className="space-y-5">
        {setData.items.map((item, idx) => {
          const r = results[item.id];
          return (
            <Card key={item.id}>
              <CardContent className="space-y-4 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="navy">Câu {idx + 1}</Badge>
                    <Badge variant="gold">{item.focusGrammar}</Badge>
                  </div>
                  <span className="text-xs text-[#556070]">{item.contextNote}</span>
                </div>

                <p className="font-editorial text-lg font-bold text-[#10223d]">
                  “{item.vietnamesePrompt}”
                </p>

                <div className="flex flex-wrap gap-2">
                  {item.hintVocab.map((h) => (
                    <span
                      key={h.en}
                      className="rounded-lg border border-[#dfd3bc] bg-[#faf7f0] px-2.5 py-1 text-xs"
                    >
                      <strong>{h.vi}</strong> →{" "}
                      <span className="font-semibold text-[#1b365d]">{h.en}</span>{" "}
                      <span className="font-ipa text-[11px] text-[#8b2635]">{h.phonetic}</span>
                    </span>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={inputs[item.id] ?? item.userProgress?.userAnswer ?? ""}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="Viết câu tiếng Anh chuẩn IELTS của bạn tại đây..."
                  className="w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] p-3 text-sm focus:border-[#1b365d] focus:outline-none"
                />

                <Button
                  variant="default"
                  size="sm"
                  disabled={checkingId === item.id || !(inputs[item.id] ?? "").trim()}
                  onClick={() => void handleCheck(item.id)}
                >
                  <Sparkles className="h-4 w-4" />
                  {checkingId === item.id ? "Đang chấm..." : "Chấm điểm & Xem câu mẫu Band 7.5+"}
                </Button>

                {r && (
                  <div className="space-y-3 rounded-2xl border border-[#dfd3bc] bg-[#faf7f0] p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-sm font-bold",
                          r.passed ? "text-[#1f4e3d]" : "text-[#8b2635]",
                        )}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Điểm chính xác: {r.score}/100
                      </span>
                      <Badge variant={r.passed ? "green" : "burgundy"}>
                        {r.status}
                      </Badge>
                    </div>
                    <p className="text-[#162032]">{r.feedbackVi}</p>

                    <div className="space-y-2 border-t border-[#e4dac5] pt-3">
                      <p className="font-bold text-[#10223d]">Câu mẫu tham khảo:</p>
                      {r.sampleAnswers.map((s, si) => (
                        <div
                          key={si}
                          className="flex items-start justify-between gap-2 rounded-xl bg-white p-3"
                        >
                          <div>
                            {s.bandNote && <Badge variant="gold">{s.bandNote}</Badge>}
                            <p className="mt-1 font-semibold text-[#10223d]">{s.en}</p>
                          </div>
                          <SpeakButton text={s.en} accent="en-GB" size="xs" />
                        </div>
                      ))}
                    </div>

                    <p className="text-[#556070]">💡 {r.explanationVi}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
