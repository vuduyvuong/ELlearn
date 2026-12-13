"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  Gamepad2,
  Grid,
  List,
  RotateCw,
  Search,
  Trophy,
} from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { IeltsLevel, Vocabulary } from "@/types";
import { cn } from "@/lib/utils";

export default function VocabularyPage() {
  const [level, setLevel] = useState<IeltsLevel | "ALL">("ALL");
  const [q, setQ] = useState("");
  const [accent, setAccent] = useState<"en-GB" | "en-US">("en-GB");
  const [hideMeaning, setHideMeaning] = useState(false);
  const [view, setView] = useState<"cards" | "table" | "game">("cards");

  // Mini-game state
  const [gameIdx, setGameIdx] = useState(0);
  const [gameScore, setGameScore] = useState(0);
  const [gamePicked, setGamePicked] = useState<string | null>(null);

  const { data: res, isLoading } = useQuery({
    queryKey: ["vocabulary-list", level, q],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: "250" });
      if (level !== "ALL") qs.set("level", level);
      if (q.trim()) qs.set("q", q.trim());
      return apiGet<Vocabulary[]>(`/vocabulary?${qs.toString()}`);
    },
  });

  const items = res?.data ?? [];
  const currentWord = items[gameIdx % Math.max(1, items.length)];
  const gameOptions =
    items.length >= 4 && currentWord
      ? [
          currentWord.meaningVi,
          items[(gameIdx + 1) % items.length].meaningVi,
          items[(gameIdx + 2) % items.length].meaningVi,
          items[(gameIdx + 3) % items.length].meaningVi,
        ].sort((a, b) => a.localeCompare(b))
      : [];

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Lexical Resource · British Racing Green"
        title="Kho Từ vựng IELTS Học thuật & Mini-Game"
        subtitle="Đầy đủ phiên âm IPA Anh–Anh / Anh–Mỹ, trọng âm, Word Family, Collocations ăn điểm Writing/Speaking và chế độ luyện phản xạ nghĩa nhanh."
        sealText="Aa"
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAccent((a) => (a === "en-GB" ? "en-US" : "en-GB"))}
            >
              {accent === "en-GB" ? "Giọng Anh-Anh (UK)" : "Giọng Anh-Mỹ (US)"}
            </Button>
            <Button
              variant={hideMeaning ? "emerald" : "outline"}
              size="sm"
              onClick={() => setHideMeaning((h) => !h)}
            >
              {hideMeaning ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {hideMeaning ? "Hiện nghĩa" : "Che nghĩa"}
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#d5c7ad] bg-[#fffdf8] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setLevel("ALL")}
            className={cn(
              "rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer",
              level === "ALL"
                ? "border-[#1f4e3d] bg-[#1f4e3d] text-white"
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
                  ? "border-[#1f4e3d] bg-[#1f4e3d] text-white"
                  : "border-[#d5c7ad] bg-[#f7f4ec] text-[#556070]",
              )}
            >
              {IELTS_LEVEL_INFO[lvl].shortLabel}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7c8594]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm từ, nghĩa, collocation..."
              className="pl-9"
            />
          </div>
          <div className="flex rounded-xl border border-[#d5c7ad] bg-[#f7f4ec] p-1">
            <button
              type="button"
              onClick={() => setView("cards")}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer",
                view === "cards" ? "bg-[#1f4e3d] text-white" : "text-[#556070]",
              )}
            >
              <Grid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("table")}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer",
                view === "table" ? "bg-[#1f4e3d] text-white" : "text-[#556070]",
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setView("game");
                setGameIdx(0);
                setGameScore(0);
                setGamePicked(null);
              }}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer",
                view === "game" ? "bg-[#8b2635] text-white" : "text-[#556070]",
              )}
            >
              <Gamepad2 className="h-3.5 w-3.5" /> Game
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-[#efe7d6]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="font-editorial text-lg font-bold text-[#10223d]">
              Không tìm thấy từ vựng phù hợp{q.trim() ? ` với "${q.trim()}"` : ""}
            </p>
            <p className="text-xs text-[#556070]">
              Hãy thử xóa bộ lọc hoặc chuyển sang trang Tra từ điển để tra cứu bất kỳ từ tiếng Anh nào.
            </p>
            <div className="flex justify-center gap-2">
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
      ) : view === "game" && currentWord ? (
        <Card className="mx-auto max-w-2xl border-b-[#8b2635]">
          <CardContent className="space-y-5 pt-6">
            <div className="flex items-center justify-between">
              <Badge variant="burgundy">
                Câu {gameIdx + 1} / {Math.min(10, items.length)}
              </Badge>
              <span className="inline-flex items-center gap-1 text-sm font-bold text-[#1f4e3d]">
                <Trophy className="h-4 w-4 text-[#a67c2e]" /> Điểm: {gameScore}
              </span>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#1b365d] to-[#1f4e3d] p-6 text-center text-white">
              <p className="text-xs tracking-wider text-[#f7e2b5] uppercase">
                Chọn nghĩa tiếng Việt chuẩn xác
              </p>
              <h3 className="font-editorial mt-2 text-3xl font-bold">
                {currentWord.word}
              </h3>
              <p className="font-ipa mt-1 text-sm text-[#e8d9b8]">
                {currentWord.phoneticUk} · ({currentWord.partOfSpeech})
              </p>
              <div className="mt-3 flex justify-center gap-2">
                <SpeakButton text={currentWord.word} accent="en-GB" label="UK" size="xs" />
                <SpeakButton text={currentWord.word} accent="en-US" label="US" size="xs" />
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {gameOptions.map((opt) => {
                const isRight = opt === currentWord.meaningVi;
                const picked = gamePicked === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(gamePicked)}
                    onClick={() => {
                      setGamePicked(opt);
                      if (isRight) setGameScore((s) => s + 1);
                    }}
                    className={cn(
                      "rounded-xl border-[1.5px] p-3.5 text-left text-sm font-semibold transition cursor-pointer",
                      !gamePicked && "border-[#d5c7ad] bg-[#fffdf8] hover:border-[#1b365d]",
                      gamePicked && isRight && "border-[#1f4e3d] bg-[#1f4e3d]/15 text-[#1f4e3d]",
                      gamePicked && picked && !isRight && "border-[#8b2635] bg-[#8b2635]/12 text-[#8b2635]",
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {gamePicked && (
              <div className="flex items-center justify-between border-t border-[#e8dec9] pt-4">
                <p className="text-xs text-[#556070]">
                  Ví dụ: <em>{currentWord.exampleEn}</em>
                </p>
                <Button
                  size="sm"
                  onClick={() => {
                    setGamePicked(null);
                    setGameIdx((i) => (i + 1) % Math.min(10, items.length));
                  }}
                >
                  <RotateCw className="h-3.5 w-3.5" /> Từ tiếp theo
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : view === "table" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#dfd3bc] bg-[#f2ece0] text-[#10223d]">
              <tr>
                <th className="p-3.5 font-bold">Từ vựng & IPA</th>
                <th className="p-3.5 font-bold">Band</th>
                <th className="p-3.5 font-bold">Nghĩa tiếng Việt</th>
                <th className="p-3.5 font-bold">Collocations IELTS</th>
                <th className="p-3.5 font-bold">Âm thanh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece3d2]">
              {items.map((v) => (
                <tr key={v.id} className="hover:bg-[#faf6eb]">
                  <td className="p-3.5">
                    <span className="font-editorial text-sm font-bold text-[#10223d]">
                      {v.word}
                    </span>{" "}
                    <span className="text-[11px] text-[#556070]">({v.partOfSpeech})</span>
                    <div className="font-ipa text-[11px] text-[#8b2635]">
                      {accent === "en-GB" ? v.phoneticUk : v.phoneticUs || v.phoneticUk}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <Badge variant="green">{IELTS_LEVEL_INFO[v.level].shortLabel}</Badge>
                  </td>
                  <td className="p-3.5 font-semibold text-[#1f4e3d]">
                    {hideMeaning ? "••••••" : v.meaningVi}
                  </td>
                  <td className="p-3.5 text-[#556070]">{v.collocations || "—"}</td>
                  <td className="p-3.5">
                    <SpeakButton text={v.word} accent={accent} size="xs" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((v) => (
            <Card key={v.id} className="border-b-[#1f4e3d]/80">
              <CardContent className="space-y-2.5 pt-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                        {v.word}
                      </h3>
                      <Badge variant="green">{IELTS_LEVEL_INFO[v.level].shortLabel}</Badge>
                      {v.cefrTag && <Badge variant="gold">{v.cefrTag}</Badge>}
                    </div>
                    <p className="font-ipa mt-1 text-xs text-[#8b2635]">
                      {accent === "en-GB" ? v.phoneticUk : v.phoneticUs || v.phoneticUk} ·{" "}
                      <span className="font-sans text-[#556070]">{v.partOfSpeech}</span>
                    </p>
                  </div>
                  <SpeakButton text={v.word} accent={accent} size="xs" />
                </div>

                <p className="text-sm font-bold text-[#1f4e3d]">
                  {hideMeaning ? "Chạm 'Hiện nghĩa' để kiểm tra trí nhớ" : v.meaningVi}
                </p>

                {v.collocations && (
                  <p className="rounded-lg bg-[#f7f4ec] px-2.5 py-1.5 text-[11px] text-[#162032]">
                    <strong>Collocations:</strong> {v.collocations}
                  </p>
                )}
                {v.exampleEn && (
                  <div className="border-t border-[#e8dec9] pt-2 text-xs text-[#556070]">
                    <p className="font-medium text-[#162032]">{v.exampleEn}</p>
                    {!hideMeaning && v.exampleVi && <p className="mt-0.5">{v.exampleVi}</p>}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
