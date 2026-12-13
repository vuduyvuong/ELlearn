"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  AudioLines,
  BookMarked,
  GitBranch,
  HelpCircle,
  RotateCw,
  Search,
  Sparkles,
} from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type {
  PhonicsCategory,
  PhonicsSymbol,
  PhrasalVerb,
  WordRoot,
} from "@/types";
import { cn } from "@/lib/utils";

const IPA_GROUPS: { id: PhonicsCategory | "ALL"; label: string }[] = [
  { id: "ALL", label: "Tất cả 44 âm" },
  { id: "MONOPHTHONG", label: "12 Nguyên âm đơn" },
  { id: "DIPHTHONG", label: "8 Nguyên âm đôi" },
  { id: "CONSONANT_UNVOICED", label: "Phụ âm vô thanh" },
  { id: "CONSONANT_VOICED", label: "Phụ âm hữu thanh" },
];

export default function PhonicsStudioPage() {
  const [mode, setMode] = useState<"ipa" | "roots" | "phrasals" | "quiz">("ipa");
  const [ipaCat, setIpaCat] = useState<PhonicsCategory | "ALL">("ALL");
  const [selectedSymbol, setSelectedSymbol] = useState<PhonicsSymbol | null>(null);
  const [accent, setAccent] = useState<"en-GB" | "en-US">("en-GB");
  const [q, setQ] = useState("");
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);

  const { data: ipaRes } = useQuery({
    queryKey: ["phonics-ipa"],
    queryFn: () => apiGet<PhonicsSymbol[]>("/phonics/ipa"),
    staleTime: 300_000,
  });

  const { data: rootsRes } = useQuery({
    queryKey: ["phonics-roots"],
    queryFn: () => apiGet<WordRoot[]>("/phonics/roots"),
    staleTime: 300_000,
  });

  const { data: phrasalsRes } = useQuery({
    queryKey: ["phonics-phrasals"],
    queryFn: () => apiGet<PhrasalVerb[]>("/phonics/phrasal-verbs"),
    staleTime: 300_000,
  });

  const ipaList = (ipaRes?.data ?? []).filter(
    (s) =>
      (ipaCat === "ALL" || s.category === ipaCat) &&
      (!q.trim() ||
        s.symbol.toLowerCase().includes(q.toLowerCase()) ||
        s.label.toLowerCase().includes(q.toLowerCase())),
  );

  const activeIpa = selectedSymbol ?? ipaList[0] ?? null;

  const roots = (rootsRes?.data ?? []).filter(
    (r) =>
      !q.trim() ||
      r.root.toLowerCase().includes(q.toLowerCase()) ||
      r.meaningVi.toLowerCase().includes(q.toLowerCase()),
  );

  const phrasals = (phrasalsRes?.data ?? []).filter(
    (p) =>
      !q.trim() ||
      p.phrase.toLowerCase().includes(q.toLowerCase()) ||
      p.meaningVi.toLowerCase().includes(q.toLowerCase()) ||
      (p.academicSynonym ?? "").toLowerCase().includes(q.toLowerCase()),
  );

  const quizSource = phrasalsRes?.data ?? [];
  const currentQuiz = quizSource[quizIdx % Math.max(1, quizSource.length)];
  const quizOptions =
    quizSource.length >= 4 && currentQuiz
      ? [
          currentQuiz.academicSynonym || currentQuiz.meaningVi,
          quizSource[(quizIdx + 3) % quizSource.length].academicSynonym ||
            quizSource[(quizIdx + 3) % quizSource.length].meaningVi,
          quizSource[(quizIdx + 7) % quizSource.length].academicSynonym ||
            quizSource[(quizIdx + 7) % quizSource.length].meaningVi,
          quizSource[(quizIdx + 11) % quizSource.length].academicSynonym ||
            quizSource[(quizIdx + 11) % quizSource.length].meaningVi,
        ].sort((a, b) => a.localeCompare(b))
      : [];

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Phonics, Word Roots & Phrasals · Burgundy Wax Seal"
        title="Phòng Lab 44 Âm IPA · Gốc từ Latin–Hy Lạp · Phrasal Verbs IELTS"
        subtitle="Trụ cột nâng tầm Pronunciation & Lexical Resource cho người Việt: sửa lỗi ngọng âm cuối/âm răng, học 1 gốc từ nhớ 4 từ học thuật và chuyển đổi Phrasal Verb sang Academic Synonym."
        sealText="IPA"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAccent((a) => (a === "en-GB" ? "en-US" : "en-GB"))}
          >
            Giọng nghe: {accent === "en-GB" ? "Anh-Anh (UK)" : "Anh-Mỹ (US)"}
          </Button>
        }
      />

      {/* 4 Studio Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "ipa", label: `44 Âm IPA (${ipaRes?.data?.length ?? 44})`, icon: AudioLines },
            { id: "roots", label: `Gốc từ Latin–Hy Lạp (${rootsRes?.data?.length ?? 30})`, icon: GitBranch },
            { id: "phrasals", label: `Phrasal Verbs & Collocations (${phrasalsRes?.data?.length ?? 40})`, icon: BookMarked },
            { id: "quiz", label: "Trắc nghiệm nhanh", icon: HelpCircle },
          ].map((t) => {
            const Icon = t.icon;
            const active = mode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id as typeof mode)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border-[1.5px] px-4 py-2 text-xs font-bold transition cursor-pointer",
                  active
                    ? "border-[#8b2635] bg-[#8b2635] text-white shadow-sm"
                    : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070] hover:bg-[#f2ece0]",
                )}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {mode !== "quiz" && (
          <div className="relative min-w-[260px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7c8594]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Lọc âm IPA, gốc từ, phrasal verb..."
              className="pl-9"
            />
          </div>
        )}
      </div>

      {/* MODE 1: 44 IPA CHART + DETAIL INSPECTOR */}
      {mode === "ipa" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {IPA_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setIpaCat(g.id)}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer",
                  ipaCat === g.id
                    ? "border-[#8b2635] bg-[#8b2635]/12 text-[#8b2635]"
                    : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
                )}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            {/* Interactive IPA Tile Board */}
            <Card>
              <CardHeader>
                <CardTitle>Bảng 44 Âm IPA Chuẩn Quốc tế</CardTitle>
                <p className="text-xs text-[#556070]">
                  Chạm từng ký hiệu để xem khẩu hình miệng, bẫy phát âm người Việt và cặp Minimal Pairs.
                </p>
              </CardHeader>
              <CardContent className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                {ipaList.length === 0 ? (
                  <div className="col-span-full space-y-2 py-8 text-center">
                    <p className="text-sm font-bold text-[#10223d]">
                      Không tìm thấy âm IPA phù hợp{q.trim() ? ` với "${q.trim()}"` : ""}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setQ("");
                        setIpaCat("ALL");
                      }}
                    >
                      Xóa bộ lọc
                    </Button>
                  </div>
                ) : ipaList.map((item) => {
                  const selected = activeIpa?.id === item.id;
                  const tone =
                    item.category === "MONOPHTHONG"
                      ? "bg-[#1b365d]/8 border-[#1b365d]/30 text-[#1b365d]"
                      : item.category === "DIPHTHONG"
                        ? "bg-[#a67c2e]/12 border-[#a67c2e]/35 text-[#7a5819]"
                        : item.category === "CONSONANT_UNVOICED"
                          ? "bg-[#8b2635]/10 border-[#8b2635]/30 text-[#8b2635]"
                          : "bg-[#1f4e3d]/10 border-[#1f4e3d]/30 text-[#1f4e3d]";
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedSymbol(item)}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-xl border-[1.5px] border-b-[3px] p-2.5 transition hover:-translate-y-0.5 cursor-pointer",
                        selected
                          ? "border-[#8b2635] bg-[#8b2635] text-white shadow-md"
                          : tone,
                      )}
                    >
                      <span className="font-ipa text-lg font-bold">
                        /{item.symbol}/
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 truncate text-[10px] font-semibold",
                          selected ? "text-white/85" : "opacity-75",
                        )}
                      >
                        {item.examples[0]?.word}
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Selected IPA Deep Detail Card */}
            {activeIpa && (
              <Card className="border-b-[#8b2635]">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-ipa flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8b2635] text-2xl font-bold text-white shadow-md">
                        /{activeIpa.symbol}/
                      </span>
                      <div>
                        <Badge variant="burgundy">{activeIpa.category.replace("_", " ")}</Badge>
                        <CardTitle className="mt-1">{activeIpa.label}</CardTitle>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="rounded-xl bg-[#faf7f0] p-3.5 space-y-2">
                    <p>
                      <strong className="text-[#10223d]">Cách phát âm:</strong>{" "}
                      {activeIpa.articulationVi}
                    </p>
                    <p>
                      <strong className="text-[#10223d]">Khẩu hình & Vị trí lưỡi:</strong>{" "}
                      {activeIpa.mouthPositionVi}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#8b2635]/30 bg-[#8b2635]/8 p-3.5">
                    <p className="flex items-center gap-1.5 font-bold text-[#8b2635]">
                      <AlertTriangle className="h-4 w-4" /> Bẫy phát âm người Việt hay mắc
                    </p>
                    <p className="mt-1 leading-relaxed text-[#162032]">
                      {activeIpa.vietnameseTrapVi}
                    </p>
                  </div>

                  <div>
                    <p className="font-bold text-[#10223d]">Dấu hiệu mặt chữ (Spellings):</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {activeIpa.spellings.map((sp) => (
                        <Badge key={sp} variant="navy">{sp}</Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="font-bold text-[#10223d]">Từ vựng IELTS minh họa (Bấm nghe UK/US):</p>
                    <div className="mt-2 space-y-2">
                      {activeIpa.examples.map((ex) => (
                        <div
                          key={ex.word}
                          className="flex items-center justify-between rounded-xl border border-[#e4dac5] bg-white px-3 py-2"
                        >
                          <div>
                            <span className="font-editorial text-sm font-bold text-[#10223d]">
                              {ex.word}
                            </span>{" "}
                            <span className="font-ipa text-[#8b2635]">{ex.ipa}</span>
                            <span className="ml-2 text-[#556070]">— {ex.meaningVi}</span>
                          </div>
                          <SpeakButton text={ex.word} accent={accent} size="xs" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {activeIpa.minimalPairs.length > 0 && (
                    <div>
                      <p className="font-bold text-[#10223d]">Cặp âm dễ nhầm (Minimal Pairs):</p>
                      <div className="mt-2 space-y-2">
                        {activeIpa.minimalPairs.map((pair, idx) => (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f2ece0] px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#1b365d]">{pair.a}</span>
                              <span className="font-ipa text-[#8b2635]">{pair.ipaA}</span>
                              <span className="text-[#7c8594]">vs</span>
                              <span className="font-bold text-[#1f4e3d]">{pair.b}</span>
                              <span className="font-ipa text-[#1f4e3d]">{pair.ipaB}</span>
                            </div>
                            <SpeakButton
                              text={`${pair.a}, ${pair.b}`}
                              accent={accent}
                              label="So sánh"
                              size="xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeIpa.mnemonicVi && (
                    <p className="rounded-xl bg-[#1f4e3d]/10 px-3 py-2 font-semibold text-[#1f4e3d]">
                      💡 Mẹo nhớ nhanh: {activeIpa.mnemonicVi}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: 30 LATIN & GREEK WORD ROOTS */}
      {mode === "roots" && (
        roots.length === 0 ? (
          <Card>
            <CardContent className="space-y-3 py-10 text-center">
              <p className="font-editorial text-lg font-bold text-[#10223d]">
                Không tìm thấy gốc từ phù hợp{q.trim() ? ` với "${q.trim()}"` : ""}
              </p>
              <Button variant="outline" size="sm" onClick={() => setQ("")}>
                Xóa bộ lọc
              </Button>
            </CardContent>
          </Card>
        ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roots.map((r) => (
            <Card key={r.id} className="border-b-[#1b365d]">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="navy">{r.origin}</Badge>
                  <Badge variant="gold">{IELTS_LEVEL_INFO[r.level].shortLabel}</Badge>
                </div>
                <CardTitle className="font-ipa mt-1 text-xl text-[#8b2635]">
                  -{r.root}-
                </CardTitle>
                <p className="text-sm font-bold text-[#10223d]">
                  {r.meaningVi}{" "}
                  <span className="font-normal text-[#556070]">({r.meaningEn})</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="space-y-1.5">
                  {r.derivatives.map((d) => (
                    <div
                      key={d.word}
                      className="flex items-center justify-between rounded-xl border border-[#e8dec9] bg-[#faf7f0] px-2.5 py-1.5"
                    >
                      <div>
                        <span className="font-bold text-[#10223d]">{d.word}</span>{" "}
                        <span className="font-ipa text-[11px] text-[#8b2635]">{d.ipa}</span>
                        <div className="text-[11px] text-[#556070]">
                          ({d.pos}) {d.meaningVi}
                        </div>
                      </div>
                      <SpeakButton text={d.word} accent={accent} size="xs" />
                    </div>
                  ))}
                </div>
                <p className="rounded-xl bg-[#1b365d]/8 p-2.5 text-[#1b365d]">
                  <strong>IELTS Boost:</strong> {r.ieltsTipVi}
                </p>
                {r.mnemonicVi && (
                  <p className="text-[11px] text-[#556070]">💡 {r.mnemonicVi}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        )
      )}

      {/* MODE 3: 40 PHRASAL VERBS & ACADEMIC SYNONYMS */}
      {mode === "phrasals" && (
        phrasals.length === 0 ? (
          <Card>
            <CardContent className="space-y-3 py-10 text-center">
              <p className="font-editorial text-lg font-bold text-[#10223d]">
                Không tìm thấy Phrasal Verb phù hợp{q.trim() ? ` với "${q.trim()}"` : ""}
              </p>
              <Button variant="outline" size="sm" onClick={() => setQ("")}>
                Xóa bộ lọc
              </Button>
            </CardContent>
          </Card>
        ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {phrasals.map((pv) => (
            <Card key={pv.id} className="border-b-[#1f4e3d]">
              <CardContent className="space-y-2.5 pt-5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                        {pv.phrase}
                      </h3>
                      <Badge variant="green">{IELTS_LEVEL_INFO[pv.level].shortLabel}</Badge>
                      <Badge variant="outline">{pv.topic}</Badge>
                    </div>
                    {pv.phonetic && (
                      <p className="font-ipa mt-0.5 text-[#8b2635]">{pv.phonetic}</p>
                    )}
                  </div>
                  <SpeakButton text={pv.phrase} accent={accent} size="xs" />
                </div>

                <p className="text-sm font-bold text-[#1f4e3d]">{pv.meaningVi}</p>

                {pv.academicSynonym && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#1b365d]/10 px-3 py-2 text-[#1b365d]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>Academic Writing Synonym:</strong> {pv.academicSynonym}
                    </span>
                  </div>
                )}

                <div className="rounded-xl bg-[#faf7f0] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#10223d]">{pv.exampleEn}</p>
                    <SpeakButton text={pv.exampleEn} accent={accent} size="xs" />
                  </div>
                  <p className="mt-1 text-[#556070]">{pv.exampleVi}</p>
                </div>

                {pv.commonMistakeVi && (
                  <p className="text-[11px] font-medium text-[#8b2635]">
                    ⚠ Lưu ý: {pv.commonMistakeVi}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        )
      )}

      {/* MODE 4: QUICK PHRASAL -> ACADEMIC SYNONYM QUIZ */}
      {mode === "quiz" && currentQuiz && (
        <Card className="mx-auto max-w-2xl border-b-[#8b2635]">
          <CardContent className="space-y-5 pt-6">
            <div className="flex items-center justify-between">
              <Badge variant="burgundy">Trắc nghiệm Nâng cấp Academic Synonym</Badge>
              <Badge variant="green">Điểm: {quizScore}</Badge>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#8b2635] to-[#1b365d] p-6 text-center text-white">
              <p className="text-xs text-[#f7e2b5]">
                Trong IELTS Writing Task 2, cụm động từ nào sau đây tương ứng học thuật với:
              </p>
              <h3 className="font-editorial mt-2 text-3xl font-bold">
                {currentQuiz.phrase}
              </h3>
              <p className="mt-1 text-sm text-white/85">({currentQuiz.meaningVi})</p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {quizOptions.map((opt) => {
                const right =
                  opt === (currentQuiz.academicSynonym || currentQuiz.meaningVi);
                const picked = quizPicked === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(quizPicked)}
                    onClick={() => {
                      setQuizPicked(opt);
                      if (right) setQuizScore((s) => s + 1);
                    }}
                    className={cn(
                      "rounded-xl border-[1.5px] p-3.5 text-left text-sm font-bold cursor-pointer",
                      !quizPicked && "border-[#d5c7ad] bg-[#fffdf8] hover:border-[#1b365d]",
                      quizPicked && right && "border-[#1f4e3d] bg-[#1f4e3d]/15 text-[#1f4e3d]",
                      quizPicked && picked && !right && "border-[#8b2635] bg-[#8b2635]/12 text-[#8b2635]",
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {quizPicked && (
              <div className="flex items-center justify-between border-t border-[#e8dec9] pt-3">
                <p className="text-xs text-[#556070]">{currentQuiz.exampleEn}</p>
                <Button
                  size="sm"
                  onClick={() => {
                    setQuizPicked(null);
                    setQuizIdx((i) => i + 1);
                  }}
                >
                  <RotateCw className="h-3.5 w-3.5" /> Câu tiếp
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
