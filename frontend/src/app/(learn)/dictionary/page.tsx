"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  History,
  Layers,
  Loader2,
  Sparkles,
  Tag,
} from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import { WordSuggestInput } from "@/components/english/WordSuggestInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DictionaryDefinition {
  meaningVi: string;
  definitionEn: string;
  usagePattern: string;
  register?: string;
  exampleEn: string;
  exampleVi: string;
}

interface DictionaryMeaningGroup {
  partOfSpeech: string;
  partOfSpeechVi: string;
  definitions: DictionaryDefinition[];
}

interface DictionarySynonym {
  word: string;
  nuanceVi: string;
  level?: string;
}

interface DictionaryAntonym {
  word: string;
  meaningVi: string;
}

interface DictionaryCollocation {
  phrase: string;
  meaningVi: string;
}

interface DictionaryWordFamilyItem {
  word: string;
  partOfSpeech: string;
  meaningVi: string;
}

interface DictionaryEntry {
  word: string;
  phoneticUk: string;
  phoneticUs: string;
  cefrLevel: string;
  ieltsBand: string;
  summaryVi: string;
  meanings: DictionaryMeaningGroup[];
  synonyms: DictionarySynonym[];
  antonyms: DictionaryAntonym[];
  collocations: DictionaryCollocation[];
  wordFamily: DictionaryWordFamilyItem[];
  commonMistakesVi: string;
  source: "hybrid-ai" | "curriculum-db" | "free-dictionary";
  curriculumMatch?: {
    id: string;
    level: string;
    lessonSlug?: string | null;
    lessonTitle?: string | null;
  } | null;
}

const SAMPLE_WORDS = [
  "mitigate",
  "resilient",
  "ubiquitous",
  "exacerbate",
  "inevitable",
  "carry out",
  "sustainable",
];

const HISTORY_STORAGE_KEY = "ellearn_dict_history_v1";
const ENTRY_CACHE_KEY = "ellearn_dict_entries_v1";

function loadCachedEntry(word: string): DictionaryEntry | undefined {
  if (typeof window === "undefined" || !word.trim()) return undefined;
  try {
    const raw = window.localStorage.getItem(ENTRY_CACHE_KEY);
    if (!raw) return undefined;
    const map = JSON.parse(raw) as Record<string, DictionaryEntry>;
    return map[word.trim().toLowerCase()];
  } catch {
    return undefined;
  }
}

function saveCachedEntry(word: string, entry: DictionaryEntry) {
  if (typeof window === "undefined" || !word.trim()) return;
  try {
    const raw = window.localStorage.getItem(ENTRY_CACHE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, DictionaryEntry>) : {};
    const key = word.trim().toLowerCase();
    delete map[key];
    map[key] = entry;
    const keys = Object.keys(map);
    if (keys.length > 25) {
      for (const oldKey of keys.slice(0, keys.length - 25)) {
        delete map[oldKey];
      }
    }
    window.localStorage.setItem(ENTRY_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

function loadHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string").slice(0, 10)
      : [];
  } catch {
    return [];
  }
}

function saveHistory(word: string): string[] {
  const cleaned = word.trim();
  if (!cleaned || typeof window === "undefined") return loadHistory();
  const prev = loadHistory().filter(
    (w) => w.toLowerCase() !== cleaned.toLowerCase(),
  );
  const next = [cleaned, ...prev].slice(0, 10);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

function DictionaryInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const activeWord = sp.get("word")?.trim() || "";

  const [draftInput, setDraftInput] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>(() => loadHistory());
  const input = draftInput ?? activeWord;

  const {
    data: res,
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: ["dictionary-lookup", activeWord.toLowerCase()],
    queryFn: async () => {
      const localHit = loadCachedEntry(activeWord);
      if (localHit) {
        return { data: localHit };
      }
      const fetched = await apiGet<DictionaryEntry>(
        `/search/dictionary?word=${encodeURIComponent(activeWord)}`,
      );
      if (fetched?.data) {
        saveCachedEntry(activeWord, fetched.data);
      }
      return fetched;
    },
    enabled: activeWord.length > 0,
    staleTime: 30 * 60_000,
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const entry = res?.data;

  const lookupWord = (raw: string) => {
    const w = raw.trim();
    if (!w) return;
    setDraftInput(null);
    setHistory(saveHistory(w));
    router.replace(`/dictionary?word=${encodeURIComponent(w)}`, {
      scroll: false,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupWord(input);
  };

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Oxford–Cambridge Bilingual Dictionary · AI Enriched"
        title="Từ điển Tra từ Anh–Việt & Việt–Anh Chuyên sâu"
        subtitle="Tra bất kỳ từ tiếng Anh hoặc tiếng Việt nào (VD: due, mitigate, hoa mai): tự động dịch chuẩn, đầy đủ phiên âm UK/US thật, loại từ, cách dùng, collocations và sắc thái từ đồng nghĩa."
        sealText="DICT"
      />

      {/* Search Form */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <WordSuggestInput
              value={input}
              onChange={(val) => setDraftInput(val)}
              onSelectSuggestion={(word) => lookupWord(word)}
              placeholder="Nhập từ tiếng Anh cần tra (VD: mitigate, resilient, take into account...)"
              autoFocus
              containerClassName="flex-1"
            />
            <Button type="submit" size="lg" disabled={!input.trim() || isFetching}>
              {isFetching ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Đang tra...
                </>
              ) : (
                "Tra từ ngay"
              )}
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-[#556070]">Gợi ý IELTS:</span>
            {SAMPLE_WORDS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => lookupWord(w)}
                className="rounded-full border border-[#d5c7ad] bg-[#faf7f0] px-2.5 py-1 font-medium text-[#1b365d] transition hover:border-[#1b365d] hover:bg-[#efe7d6] cursor-pointer"
              >
                {w}
              </button>
            ))}
          </div>

          {history.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#ece3d1] pt-3 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#556070]">
                <History className="h-3.5 w-3.5" /> Tra gần đây:
              </span>
              {history.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => lookupWord(w)}
                  className="rounded-full bg-[#1b365d]/8 px-2.5 py-0.5 font-semibold text-[#1b365d] hover:bg-[#1b365d]/15 cursor-pointer"
                >
                  {w}
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Loading State */}
      {isFetching && !entry && (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1b365d]" />
            <p className="font-editorial text-lg font-bold text-[#10223d]">
              Đang phân tích chi tiết từ &ldquo;{activeWord}&rdquo;...
            </p>
            <p className="text-xs text-[#556070]">
              Đang tổng hợp phiên âm UK/US, phân loại từ, cấu trúc cách dùng và sắc thái từ đồng nghĩa.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {isError && !isFetching && (
        <Card className="border-[#8b2635]/40 bg-[#8b2635]/8">
          <CardContent className="pt-5 text-sm text-[#8b2635]">
            <strong>Không thể tra từ &ldquo;{activeWord}&rdquo;:</strong>{" "}
            {error instanceof Error
              ? error.message
              : "Vui lòng kiểm tra lại chính tả hoặc thử lại sau vài giây."}
          </CardContent>
        </Card>
      )}

      {/* Dictionary Entry Detail */}
      {entry && (
        <div className="space-y-5">
          {/* Word Hero Card */}
          <Card className="border-b-[#8b2635]">
            <CardContent className="space-y-4 pt-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-editorial text-3xl font-bold text-[#10223d] sm:text-4xl">
                      {entry.word}
                    </h2>
                    {entry.cefrLevel && <Badge variant="gold">{entry.cefrLevel}</Badge>}
                    {entry.ieltsBand && <Badge variant="navy">{entry.ieltsBand}</Badge>}
                    {entry.meanings.map((m) => (
                      <Badge key={m.partOfSpeech} variant="teal">
                        {m.partOfSpeechVi} ({m.partOfSpeech})
                      </Badge>
                    ))}
                  </div>

                  {(entry.phoneticUk || entry.phoneticUs) && (
                    <p className="font-ipa flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[#8b2635]">
                      {entry.phoneticUk && (
                        <span className="whitespace-nowrap">UK {entry.phoneticUk}</span>
                      )}
                      {entry.phoneticUk && entry.phoneticUs && (
                        <span aria-hidden="true">·</span>
                      )}
                      {entry.phoneticUs && (
                        <span className="whitespace-nowrap">US {entry.phoneticUs}</span>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SpeakButton text={entry.word} accent="en-GB" label="Nghe UK" size="md" />
                  <SpeakButton text={entry.word} accent="en-US" label="Nghe US" size="md" />
                </div>
              </div>

              {entry.summaryVi && (
                <p className="rounded-xl border border-[#d8cbb1] bg-[#f7f4ec] px-4 py-3 text-base font-bold text-[#1f4e3d]">
                  {entry.summaryVi}
                </p>
              )}

              {entry.curriculumMatch?.lessonSlug && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1b365d]/20 bg-[#1b365d]/6 px-4 py-2.5 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#1b365d]">
                    <BookOpen className="h-4 w-4" />
                    Từ này nằm trong bài học:{" "}
                    <strong>{entry.curriculumMatch.lessonTitle}</strong>
                  </span>
                  <Link
                    href={`/lessons/${entry.curriculumMatch.lessonSlug}`}
                    className="inline-flex items-center gap-1 font-bold text-[#8b2635] hover:underline"
                  >
                    Mở bài học <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Part of Speech & Detailed Usage */}
          <div className="space-y-4">
            <h3 className="font-editorial flex items-center gap-2 text-xl font-bold text-[#10223d]">
              <Tag className="h-5 w-5 text-[#1b365d]" />
              Loại từ, Nghĩa &amp; Cách dùng chi tiết
            </h3>

            {entry.meanings.map((group, gIdx) => (
              <Card key={`${group.partOfSpeech}-${gIdx}`}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="navy" className="text-xs">
                      {group.partOfSpeechVi}
                    </Badge>
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#8b2635]">
                      {group.partOfSpeech}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {group.definitions.map((def, dIdx) => (
                    <div
                      key={dIdx}
                      className="space-y-2.5 rounded-xl border border-[#e4dac5] bg-[#fffdf8] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#10223d]">
                            <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1b365d] text-[11px] font-bold text-white">
                              {dIdx + 1}
                            </span>
                            {def.meaningVi}
                          </p>
                          {def.definitionEn && (
                            <p className="pl-7 text-xs italic text-[#556070]">
                              {def.definitionEn}
                            </p>
                          )}
                        </div>
                        {def.register && <Badge variant="outline">{def.register}</Badge>}
                      </div>

                      {def.usagePattern && (
                        <div className="rounded-lg border border-[#a67c2e]/35 bg-[#a67c2e]/10 px-3 py-2 text-xs text-[#5c4312]">
                          <strong className="text-[#8b2635]">Cách dùng &amp; Cấu trúc:</strong>{" "}
                          {def.usagePattern}
                        </div>
                      )}

                      {def.exampleEn && (
                        <div className="flex items-start justify-between gap-2 rounded-lg bg-[#f7f4ec] px-3 py-2.5 text-xs">
                          <div>
                            <p className="font-semibold text-[#10223d]">{def.exampleEn}</p>
                            {def.exampleVi && (
                              <p className="mt-0.5 text-[#556070]">{def.exampleVi}</p>
                            )}
                          </div>
                          <SpeakButton text={def.exampleEn} size="xs" />
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Synonyms & Antonyms */}
          {(entry.synonyms.length > 0 || entry.antonyms.length > 0) && (
            <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Sparkles className="h-5 w-5 text-[#1f4e3d]" />
                    Từ đồng nghĩa (Synonyms) &amp; Sắc thái phân biệt
                  </CardTitle>
                  <p className="text-xs text-[#556070]">
                    Bấm vào bất kỳ từ đồng nghĩa nào để tra cứu chi tiết từ đó ngay lập tức.
                  </p>
                </CardHeader>
                <CardContent className="grid gap-2.5 sm:grid-cols-2">
                  {entry.synonyms.map((syn) => (
                    <div
                      key={syn.word}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#d8cbb1] bg-[#faf7f0] p-3 transition hover:border-[#1f4e3d]"
                    >
                      <button
                        type="button"
                        onClick={() => lookupWord(syn.word)}
                        className="flex-1 text-left cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-editorial text-base font-bold text-[#1f4e3d] hover:underline">
                            {syn.word}
                          </span>
                          {syn.level && <Badge variant="gold">{syn.level}</Badge>}
                        </div>
                        {syn.nuanceVi && (
                          <p className="mt-1 text-xs text-[#4b4439]">{syn.nuanceVi}</p>
                        )}
                      </button>
                      <SpeakButton text={syn.word} size="xs" />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Từ trái nghĩa (Antonyms)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {entry.antonyms.length > 0 ? (
                    entry.antonyms.map((ant) => (
                      <button
                        key={ant.word}
                        type="button"
                        onClick={() => lookupWord(ant.word)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#e4dac5] bg-[#fffdf8] px-3 py-2 text-left text-xs transition hover:border-[#8b2635] cursor-pointer"
                      >
                        <span className="font-bold text-[#8b2635]">{ant.word}</span>
                        <span className="text-[#556070]">{ant.meaningVi}</span>
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-[#556070]">
                      Từ này không có từ trái nghĩa trực tiếp phổ biến.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Collocations & Word Family */}
          {(entry.collocations.length > 0 || entry.wordFamily.length > 0) && (
            <div className="grid gap-5 md:grid-cols-2">
              {entry.collocations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Layers className="h-5 w-5 text-[#1b365d]" />
                      Collocations hay dùng trong IELTS
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {entry.collocations.map((col) => (
                      <div
                        key={col.phrase}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#e4dac5] bg-[#f7f4ec] px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#10223d]">{col.phrase}</p>
                          {col.meaningVi && (
                            <p className="text-[#556070]">{col.meaningVi}</p>
                          )}
                        </div>
                        <SpeakButton text={col.phrase} size="xs" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {entry.wordFamily.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Họ từ (Word Family)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {entry.wordFamily.map((wf) => (
                      <button
                        key={`${wf.word}-${wf.partOfSpeech}`}
                        type="button"
                        onClick={() => lookupWord(wf.word)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#e4dac5] bg-[#fffdf8] px-3 py-2 text-left text-xs transition hover:border-[#1b365d] cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <strong className="text-[#1b365d]">{wf.word}</strong>
                          {wf.partOfSpeech && (
                            <Badge variant="outline">{wf.partOfSpeech}</Badge>
                          )}
                        </div>
                        <span className="text-[#556070]">{wf.meaningVi}</span>
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Common Mistakes */}
          {entry.commonMistakesVi && (
            <Card className="border-2 border-[#a67c2e]/40 bg-[#a67c2e]/10">
              <CardContent className="flex items-start gap-3 pt-5 text-xs text-[#4b3810]">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8b2635]" />
                <div>
                  <p className="font-bold text-[#8b2635]">
                    Lưu ý lỗi sai người Việt hay gặp:
                  </p>
                  <p className="mt-1 leading-relaxed">{entry.commonMistakesVi}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function DictionaryPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[#efe7d6]" />}>
      <DictionaryInner />
    </Suspense>
  );
}
