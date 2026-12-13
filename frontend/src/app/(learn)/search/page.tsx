"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api-client";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import {
  useDebouncedValue,
  WordSuggestInput,
} from "@/components/english/WordSuggestInput";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Grammar, PhonicsSymbol, PhrasalVerb, Vocabulary, WordRoot } from "@/types";

interface SearchResponse {
  vocabulary: Vocabulary[];
  grammar: Grammar[];
  phonics: PhonicsSymbol[];
  wordRoots: WordRoot[];
  phrasalVerbs: PhrasalVerb[];
  lessons: { id: string; slug: string; title: string; summary: string | null }[];
}

function SearchInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const debouncedQ = useDebouncedValue(q.trim(), 220);

  const { data: res, isFetching } = useQuery({
    queryKey: ["global-search", debouncedQ.toLowerCase()],
    queryFn: () =>
      apiGet<SearchResponse>(`/search?q=${encodeURIComponent(debouncedQ)}`),
    enabled: debouncedQ.length > 0,
    staleTime: 5 * 60_000,
  });

  const data = res?.data;

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Bilingual English–Vietnamese Index"
        title="Tra cứu Toàn kho ELlearn IELTS"
        subtitle="Tìm kiếm đồng thời Từ vựng, Ngữ pháp, 44 Âm IPA, Gốc từ Latin–Hy Lạp, Phrasal Verbs và Bài học."
      />

      <WordSuggestInput
        value={q}
        onChange={setQ}
        onSelectSuggestion={(word) =>
          router.push(`/dictionary?word=${encodeURIComponent(word)}`)
        }
        placeholder="Nhập tiếng Anh hoặc tiếng Việt (VD: mitigate, inversion, spect, carry out, θ...)"
        autoFocus
        containerClassName="max-w-2xl"
      />

      {q.trim().length > 0 && (
        <Link
          href={`/dictionary?word=${encodeURIComponent(q.trim())}`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1b365d]/30 bg-[#1b365d]/6 px-4 py-3 text-xs transition hover:border-[#1b365d]"
        >
          <div>
            <p className="font-bold text-[#10223d]">
              Tra từ điển chi tiết cho &ldquo;{q.trim()}&rdquo;
            </p>
            <p className="mt-0.5 text-[#556070]">
              Xem đầy đủ phiên âm UK/US, loại từ, cấu trúc cách dùng, collocations &amp; từ đồng nghĩa
            </p>
          </div>
          <Badge variant="navy">Mở Từ điển →</Badge>
        </Link>
      )}

      {isFetching && <p className="text-xs text-[#556070]">Đang tìm kiếm...</p>}

      {data &&
        data.vocabulary.length === 0 &&
        data.phonics.length === 0 &&
        data.phrasalVerbs.length === 0 &&
        data.wordRoots.length === 0 &&
        data.grammar.length === 0 &&
        data.lessons.length === 0 &&
        !isFetching && (
          <Card>
            <CardContent className="space-y-3 py-8 text-center">
              <p className="font-editorial text-lg font-bold text-[#10223d]">
                Không tìm thấy kết quả phù hợp cho &ldquo;{debouncedQ}&rdquo;
              </p>
              <p className="text-xs text-[#556070]">
                Bạn có thể xóa bộ lọc để thử từ khóa khác, hoặc mở Từ điển Anh–Việt để tra cứu bất kỳ từ tiếng Anh nào.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setQ("")}
                  className="rounded-xl border border-[#d5c7ad] bg-[#faf7f0] px-3.5 py-2 text-xs font-bold text-[#10223d] hover:border-[#1b365d] cursor-pointer"
                >
                  Xóa tìm kiếm
                </button>
                <Link
                  href={`/dictionary?word=${encodeURIComponent(debouncedQ)}`}
                  className="rounded-xl bg-[#1b365d] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#132847]"
                >
                  Tra trong Từ điển AI →
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

      {data && (
        <div className="space-y-6">
          {data.phonics.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                Âm IPA ({data.phonics.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {data.phonics.map((p) => (
                  <Link key={p.id} href={`/phonics?q=${encodeURIComponent(p.symbol)}`}>
                    <Card className="transition hover:border-[#8b2635]">
                      <CardContent className="pt-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-ipa text-lg font-bold text-[#8b2635]">
                            {p.symbol}
                          </span>
                          <Badge variant="burgundy">{p.label}</Badge>
                        </div>
                        {p.vietnameseTrapVi && (
                          <p className="mt-1.5 line-clamp-2 text-[#556070]">
                            {p.vietnameseTrapVi}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {data.vocabulary.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                Từ vựng ({data.vocabulary.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {data.vocabulary.map((v) => (
                  <Card key={v.id} className="transition hover:border-[#1b365d]">
                    <CardContent className="flex items-start justify-between gap-2 pt-4">
                      <Link
                        href={`/dictionary?word=${encodeURIComponent(v.word)}`}
                        className="flex-1"
                      >
                        <p className="font-bold text-[#10223d] hover:underline">{v.word}</p>
                        <p className="font-ipa text-xs text-[#8b2635]">{v.phoneticUk}</p>
                        <p className="mt-1 text-xs text-[#1f4e3d]">{v.meaningVi}</p>
                      </Link>
                      <SpeakButton text={v.word} size="xs" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {data.phrasalVerbs.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                Phrasal Verbs ({data.phrasalVerbs.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {data.phrasalVerbs.map((pv) => (
                  <Link
                    key={pv.id}
                    href={`/dictionary?word=${encodeURIComponent(pv.phrase)}`}
                  >
                    <Card className="transition hover:border-[#1b365d]">
                      <CardContent className="pt-4 text-xs">
                        <div className="flex items-center justify-between">
                          <strong className="text-sm text-[#10223d] hover:underline">
                            {pv.phrase}
                          </strong>
                          {pv.academicSynonym && (
                            <Badge variant="navy">{pv.academicSynonym}</Badge>
                          )}
                        </div>
                        <p className="mt-1 text-[#1f4e3d]">{pv.meaningVi}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {data.wordRoots.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                Gốc từ Latin–Hy Lạp ({data.wordRoots.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-3">
                {data.wordRoots.map((r) => (
                  <Link
                    key={r.id}
                    href={`/phonics?mode=roots&q=${encodeURIComponent(r.root)}`}
                  >
                    <Card className="transition hover:border-[#8b2635]">
                      <CardContent className="pt-4 text-xs">
                        <p className="font-ipa text-sm font-bold text-[#8b2635]">-{r.root}-</p>
                        <p className="mt-1 font-semibold text-[#10223d]">{r.meaningVi}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {data.grammar.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                Ngữ pháp ({data.grammar.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {data.grammar.map((g) => (
                  <Link
                    key={g.id}
                    href={
                      g.lesson?.slug
                        ? `/lessons/${g.lesson.slug}`
                        : `/grammar?q=${encodeURIComponent(g.pattern)}`
                    }
                  >
                    <Card className="transition hover:border-[#a67c2e]">
                      <CardContent className="pt-4 text-xs">
                        <p className="font-bold text-[#10223d] hover:underline">{g.pattern}</p>
                        <p className="mt-1 text-[#556070]">{g.meaningVi}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {data.lessons.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                Bài học ({data.lessons.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {data.lessons.map((l) => (
                  <Link key={l.id} href={`/lessons/${l.slug}`}>
                    <Card className="hover:border-[#1b365d]">
                      <CardContent className="pt-4 text-xs">
                        <p className="font-bold text-[#1b365d]">{l.title}</p>
                        <p className="mt-1 text-[#556070]">{l.summary}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[#efe7d6]" />}>
      <SearchInner />
    </Suspense>
  );
}
