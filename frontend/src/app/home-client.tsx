"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  BookText,
  ClipboardCheck,
  GraduationCap,
  Layers,
  PenLine,
  Sparkles,
  Target,
} from "lucide-react";
import { apiGet } from "@/lib/api-client";
import {
  ALL_IELTS_LEVELS,
  ELLEARN_STATS,
  IELTS_LEVEL_INFO,
} from "@/lib/curriculum-meta";
import { DailyStudyPlanCard } from "@/components/english/DailyStudyPlanCard";
import {
  IeltsWordCube3D,
  Tilt3DCard,
  type IeltsCubeWord,
} from "@/components/english/Interactive3D";
import {
  EditorialSectionHeader,
  WaxSealStamp,
} from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  Course,
  IeltsLevel,
  PersonalizedDailyPlan,
  ProgressSummary,
} from "@/types";
import { cn } from "@/lib/utils";

const WORD_OF_DAY: Record<IeltsLevel, IeltsCubeWord> = {
  FOUNDATION: {
    word: "consistent",
    ipa: "/kənˈsɪstənt/",
    band: "4.5",
    pos: "adjective",
    meaningVi: "đều đặn, nhất quán",
    collocation: "consistent practice · stay consistent",
    exampleEn: "Consistent daily listening builds confidence far faster than cramming.",
  },
  BAND_5: {
    word: "sustainable",
    ipa: "/səˈsteɪnəbl/",
    band: "5.5",
    pos: "adjective",
    meaningVi: "bền vững, thân thiện môi trường",
    collocation: "sustainable development · sustainable energy",
    exampleEn: "Sustainable urban transport reduces carbon emissions and traffic noise.",
  },
  BAND_6: {
    word: "ubiquitous",
    ipa: "/juːˈbɪkwɪtəs/",
    band: "6.5",
    pos: "adjective",
    meaningVi: "phổ biến khắp mọi nơi",
    collocation: "become ubiquitous · ubiquitous smartphones",
    exampleEn: "Contactless payments have become ubiquitous across major cities.",
  },
  BAND_7: {
    word: "mitigate",
    ipa: "/ˈmɪtɪɡeɪt/",
    band: "7.5",
    pos: "verb",
    meaningVi: "giảm thiểu (rủi ro, tác hại)",
    collocation: "mitigate climate risks · mitigate adverse effects",
    exampleEn: "Expanding green canopies helps mitigate extreme urban summer heat.",
  },
  BAND_8: {
    word: "pragmatic",
    ipa: "/præɡˈmætɪk/",
    band: "8.5",
    pos: "adjective",
    meaningVi: "thực tiễn, thiết thực",
    collocation: "pragmatic approach · pragmatic compromise",
    exampleEn: "A pragmatic policy balances economic resilience with ecological limits.",
  },
};

const SKILL_PILLARS = [
  {
    href: "/vocabulary",
    title: "Kho Từ vựng IELTS",
    desc: "Phiên âm IPA Anh–Mỹ, Family Words, Collocations, Flashcard & Mini-Games.",
    badge: `${ELLEARN_STATS.vocabulary}+ từ trọng tâm`,
    icon: BookOpen,
    accent: "border-b-[#1f4e3d]",
    iconBg: "bg-[#1f4e3d] text-white",
  },
  {
    href: "/phonics",
    title: "Phonics & IPA Studio",
    desc: "44 âm IPA chuẩn khẩu hình + 30 Gốc từ Latin/Hy Lạp + 40 Phrasal Verbs học thuật.",
    badge: "44 IPA · 30 Roots · 40 Phrasals",
    icon: AudioLines,
    accent: "border-b-[#8b2635]",
    iconBg: "bg-[#8b2635] text-white",
  },
  {
    href: "/grammar",
    title: "Ngữ pháp IELTS 4 tầng",
    desc: "Bản chất IELTS · Công thức · Ví dụ nâng Band · Bẫy hay mất điểm + bài tập chấm ngay.",
    badge: `${ELLEARN_STATS.grammarPatterns} chủ điểm · ${ELLEARN_STATS.grammarExercises} drills`,
    icon: PenLine,
    accent: "border-b-[#a67c2e]",
    iconBg: "bg-[#a67c2e] text-white",
  },
  {
    href: "/reading",
    title: "Đọc hiểu & Dịch Paraphrase",
    desc: "Bài đọc Academic có Evidence Quote & luyện dịch Việt → Anh nâng Band 7.5–8.5.",
    badge: "Academic Reading & Vi→En",
    icon: BookText,
    accent: "border-b-[#1f5666]",
    iconBg: "bg-[#1f5666] text-white",
  },
  {
    href: "/flashcard",
    title: "FSRS & Listening Studio",
    desc: "Ôn thẻ nhớ lâu FSRS-5 hỗ trợ Offline PWA, nghe chép chính tả & AI Listening.",
    badge: "FSRS-5 · Dual Accent UK/US",
    icon: Layers,
    accent: "border-b-[#1b365d]",
    iconBg: "bg-[#1b365d] text-white",
  },
];

export function HomeClient() {
  const { data: session } = useSession();
  const [selectedLevel, setSelectedLevel] = useState<IeltsLevel>(
    session?.user?.ieltsLevel ?? "BAND_6",
  );

  const { data: coursesRes } = useQuery({
    queryKey: ["courses-home"],
    queryFn: () => apiGet<Course[]>("/courses"),
    staleTime: 120_000,
  });

  const { data: progressRes } = useQuery({
    queryKey: ["progress-home"],
    queryFn: () =>
      apiGet<ProgressSummary>("/progress/summary", session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  const { data: dailyPlanRes } = useQuery({
    queryKey: ["daily-plan-home"],
    queryFn: () =>
      apiGet<PersonalizedDailyPlan>("/progress/daily-plan", session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  const levelMeta = IELTS_LEVEL_INFO[selectedLevel];
  const wordOfDay = WORD_OF_DAY[selectedLevel];
  const courses = coursesRes?.data ?? [];
  const activeCourse = courses.find((c) => c.level === selectedLevel);
  const progress = progressRes?.data;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-[#c8b282]/70 bg-gradient-to-br from-[#1b365d] via-[#142a4a] to-[#1a3d33] p-6 text-[#fffdf8] shadow-[0_20px_50px_-18px_rgba(16,34,61,0.55)] sm:p-8">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_240px] lg:items-center">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <WaxSealStamp text={levelMeta.sealMark} size="sm" />
              <span className="rounded-full border border-[#d5b874]/50 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wider text-[#f7e2b5] uppercase">
                Oxford Editorial · IELTS Foundation → Band 8.0+
              </span>
            </div>

            <div>
              <h1 className="font-editorial text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
                Chinh phục IELTS chuẩn bài bản — Từ phát âm IPA đến tư duy Band 8.0+
              </h1>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#e8e3d5] sm:text-sm">
                Hệ sinh thái tự học tiếng Anh toàn diện cho người Việt: 5 chặng Foundation → Band 8.0+,
                44 âm IPA & Gốc từ Latin–Hy Lạp, Flashcard FSRS nhớ sâu, Reading & Dịch Paraphrase và
                Gia sư <strong>Coach Oliver AI</strong> đối thoại giọng nói 1–1.
              </p>
            </div>

            {/* 5 IELTS Band Switcher */}
            <div className="flex flex-wrap gap-2">
              {ALL_IELTS_LEVELS.map((lvl) => {
                const info = IELTS_LEVEL_INFO[lvl];
                const active = lvl === selectedLevel;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                      active
                        ? "border-[#e6c781] bg-[#fffdf8] text-[#10223d] shadow-md"
                        : "border-white/20 bg-white/10 text-white/90 hover:bg-white/20",
                    )}
                  >
                    {info.shortLabel}
                    <span className="ml-1 text-[10px] opacity-75">
                      ({info.cefr})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Word of the Day strip */}
            <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold tracking-wider text-[#f7e2b5] uppercase">
                    Từ vựng hôm nay · {levelMeta.shortLabel}
                  </span>
                  <span className="font-editorial text-base font-bold text-white">
                    {wordOfDay.word}
                  </span>
                  <span className="font-ipa text-xs text-[#e8d9b8]">
                    {wordOfDay.ipa}
                  </span>
                  <span className="text-xs text-white/85">
                    — {wordOfDay.meaningVi}
                  </span>
                </div>
                <p className="text-xs text-white/80 italic">
                  “{wordOfDay.exampleEn}”
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <SpeakButton text={wordOfDay.word} accent="en-GB" label="UK" size="xs" />
                <SpeakButton text={wordOfDay.word} accent="en-US" label="US" size="xs" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/courses">
                <Button variant="gold" size="lg">
                  <GraduationCap className="h-4 w-4" />
                  Bắt đầu lộ trình {levelMeta.shortLabel}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href={`/ielts/${selectedLevel}`}>
                <Button variant="secondary" size="lg">
                  <Target className="h-4 w-4" />
                  Đánh giá Band & Thi thử
                </Button>
              </Link>
            </div>
          </div>

          {/* Interactive 3D Word Cube */}
          <div className="flex flex-col items-center justify-center gap-2">
            <IeltsWordCube3D item={wordOfDay} />
            <span className="text-[11px] font-medium text-[#e8d9b8]">
              Khối Từ vựng IELTS 3D · Chạm để lật 4 mặt
            </span>
          </div>
        </div>
      </section>

      {/* Personalized Daily Plan (when logged in) */}
      {dailyPlanRes?.data && <DailyStudyPlanCard plan={dailyPlanRes.data} />}

      {/* Quick Progress Overview when logged in */}
      {progress && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-semibold text-[#556070]">Bài học hoàn thành</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-[#1b365d]">
                {progress.completedLessons} / {progress.totalLessons}
              </p>
              <p className="mt-1 text-[11px] text-[#556070]">Lộ trình 5 Band IELTS</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-semibold text-[#556070]">Từ vựng đã nạp FSRS</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-[#1f4e3d]">
                {progress.learnedVocab} từ
              </p>
              <p className="mt-1 text-[11px] text-[#8b2635]">
                {progress.dueVocab} thẻ cần ôn hôm nay
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-semibold text-[#556070]">Điểm Quiz trung bình</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-[#a67c2e]">
                {progress.avgQuizScore}%
              </p>
              <p className="mt-1 text-[11px] text-[#556070]">Tự chấm kèm giải thích</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs font-semibold text-[#556070]">Hạng học giả Oxford</p>
              <p className="font-editorial mt-1 text-xl font-bold text-[#8b2635]">
                {progress.rewards?.rankTitle ?? "Oxford Freshman"}
              </p>
              <p className="mt-1 text-[11px] text-[#556070]">
                {progress.rewards?.xp ?? 0} XP · Streak {progress.streakDays} ngày
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 5 Skill Pillars */}
      <section className="space-y-4">
        <EditorialSectionHeader
          eyebrow="5 Trụ cột Chinh phục IELTS"
          title="Hệ sinh thái luyện tập 5 sắc độ Oxford"
          subtitle="Mỗi phân hệ được thiết kế chuyên sâu như một phòng lab riêng biệt — từ phát âm 44 âm IPA đến đề thi thích ứng."
          sealText="5★"
        />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {SKILL_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Link key={pillar.href} href={pillar.href} className="block">
                <Tilt3DCard className="h-full">
                  <Card className={cn("h-full border-b-[5px]", pillar.accent)}>
                    <CardContent className="flex h-full flex-col justify-between pt-5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              "flex h-10 w-10 items-center justify-center rounded-xl shadow-sm",
                              pillar.iconBg,
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <ArrowRight className="h-4 w-4 text-[#7c8594]" />
                        </div>
                        <h3 className="font-editorial mt-3 text-base font-bold text-[#10223d]">
                          {pillar.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#556070]">
                          {pillar.desc}
                        </p>
                      </div>
                      <div className="mt-4">
                        <Badge variant="default">{pillar.badge}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </Tilt3DCard>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Active Course Preview */}
      <section className="space-y-4">
        <EditorialSectionHeader
          eyebrow={`Chặng đang chọn · ${levelMeta.bandRange}`}
          title={activeCourse?.title ?? levelMeta.titleVi}
          subtitle={activeCourse?.description ?? levelMeta.subtitleVi}
          action={
            <Link href="/courses">
              <Button variant="outline" size="sm">
                Xem trọn bộ 5 Band <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          }
        />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(activeCourse?.lessons ?? []).map((lesson) => (
            <Link key={lesson.id} href={`/lessons/${lesson.slug}`}>
              <Card className="h-full hover:border-[#1b365d]/60">
                <CardContent className="flex h-full flex-col justify-between pt-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="navy">Unit {String(lesson.order).padStart(2, "0")}</Badge>
                      {lesson.isPro && <Badge variant="gold">Pro</Badge>}
                    </div>
                    <h3 className="font-editorial mt-2.5 text-base font-bold text-[#10223d]">
                      {lesson.title}
                    </h3>
                    {lesson.summary && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#556070]">
                        {lesson.summary}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#e8dec9] pt-3 text-[11px] font-semibold text-[#556070]">
                    <span>
                      {lesson._count?.vocabulary ?? 0} từ ·{" "}
                      {lesson._count?.grammar ?? 0} ngữ pháp
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#1b365d]">
                      Học ngay <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA Banner for Adaptive Mock Exam */}
      <Card className="border-2 border-[#a67c2e]/50 bg-gradient-to-r from-[#fffdf8] via-[#faf4e4] to-[#f4ead1]">
        <CardContent className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#8b2635] text-white shadow-md">
              <ClipboardCheck className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-editorial text-lg font-bold text-[#10223d]">
                Thử sức Đề thi Thích ứng IELTS Adaptive (3 Tầng độ khó)
              </h3>
              <p className="mt-1 text-xs text-[#556070] sm:text-sm">
                Hệ thống tự động tăng/giảm độ khó theo từng câu trả lời, ước tính Band điểm hiện tại và chỉ rõ lỗ hổng cần vá.
              </p>
            </div>
          </div>
          <Link href={`/quiz/adaptive/${selectedLevel}`}>
            <Button variant="burgundy" size="lg">
              <Sparkles className="h-4 w-4" /> Thi Adaptive ngay
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
