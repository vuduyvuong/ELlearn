"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Lightbulb,
  MessageCircle,
  PenLine,
  Send,
} from "lucide-react";
import { apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LessonDetail } from "@/types";
import { cn } from "@/lib/utils";

export default function LessonDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"vocab" | "grammar" | "quiz" | "discuss">("vocab");
  const [accent, setAccent] = useState<"en-GB" | "en-US">("en-GB");
  const [srsNotice, setSrsNotice] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [exerciseAnswers, setExerciseAnswers] = useState<
    Record<string, { isCorrect: boolean; correctAnswer: string; explanation: string; selected: string }>
  >({});

  const { data: res, isLoading } = useQuery({
    queryKey: ["lesson-detail", slug],
    queryFn: () => apiGet<LessonDetail>(`/lessons/${slug}`, session?.accessToken),
  });

  const lesson = res?.data;

  const completeMutation = useMutation({
    mutationFn: () =>
      apiPatch(
        `/progress/lessons/${lesson?.id}`,
        { status: "COMPLETED" },
        session?.accessToken,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["lesson-detail", slug] });
      void queryClient.invalidateQueries({ queryKey: ["progress-summary-shell"] });
    },
  });

  const bulkSrsMutation = useMutation({
    mutationFn: () =>
      apiPost<{ totalInLesson: number; added: number }>(
        "/srs/add-lesson",
        { lessonId: lesson?.id },
        session?.accessToken,
      ),
    onSuccess: (r) => {
      setSrsNotice(
        `Đã nạp ${r.data.added}/${r.data.totalInLesson} từ mới vào bộ thẻ FSRS của bạn!`,
      );
    },
  });

  const commentMutation = useMutation({
    mutationFn: () =>
      apiPost(
        `/lessons/${lesson?.id}/comments`,
        { body: commentBody },
        session?.accessToken,
      ),
    onSuccess: () => {
      setCommentBody("");
      void queryClient.invalidateQueries({ queryKey: ["lesson-detail", slug] });
    },
  });

  const handleCheckExercise = async (exerciseId: string, option: string) => {
    try {
      const r = await apiPost<{
        isCorrect: boolean;
        correctAnswer: string;
        explanation: string;
        selected: string;
      }>(`/grammar/exercises/${exerciseId}/check`, { answer: option });
      setExerciseAnswers((prev) => ({ ...prev, [exerciseId]: r.data }));
    } catch {
      // ignore
    }
  };

  if (isLoading || !lesson) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-2xl bg-[#efe7d6]" />
        <div className="h-80 animate-pulse rounded-2xl bg-[#efe7d6]" />
      </div>
    );
  }

  const isCompleted = lesson.userProgress?.status === "COMPLETED";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border-[1.5px] border-[#d5c7ad] bg-gradient-to-r from-[#1b365d] to-[#132847] p-6 text-[#fffdf8]">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e8d9b8] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại lộ trình IELTS
        </Link>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="hero-gold">Unit {String(lesson.order).padStart(2, "0")}</Badge>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white">
                {lesson.course.title}
              </span>
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-bold sm:text-3xl">
              {lesson.title}
            </h1>
            {lesson.summary && (
              <p className="mt-1.5 max-w-3xl text-xs text-white/85 sm:text-sm">
                {lesson.summary}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAccent((a) => (a === "en-GB" ? "en-US" : "en-GB"))}
              className="rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Giọng đọc: {accent === "en-GB" ? "Anh-Anh (UK)" : "Anh-Mỹ (US)"}
            </button>
            {session?.accessToken && (
              <Button
                variant={isCompleted ? "emerald" : "gold"}
                size="sm"
                disabled={completeMutation.isPending}
                onClick={() => completeMutation.mutate()}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isCompleted ? "Đã hoàn thành bài" : "Đánh dấu hoàn thành"}
              </Button>
            )}
          </div>
        </div>

        {lesson.content.objectives && lesson.content.objectives.length > 0 && (
          <div className="mt-4 grid gap-2 border-t border-white/15 pt-4 sm:grid-cols-3">
            {lesson.content.objectives.map((obj, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-xl bg-white/8 px-3 py-2 text-xs text-white/90"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f7e2b5]" />
                <span>{obj}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4-Tab Studio Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "vocab", label: `01 Từ vựng (${lesson.vocabulary.length})`, icon: BookOpen },
          { id: "grammar", label: `02 Ngữ pháp & Hội thoại (${lesson.grammar.length})`, icon: PenLine },
          { id: "quiz", label: "03 Bài tập & Kiểm tra Unit", icon: ClipboardCheck },
          { id: "discuss", label: `04 Examiner Tip & Thảo luận (${lesson.comments.length})`, icon: MessageCircle },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border-[1.5px] px-4 py-2 text-xs font-bold transition cursor-pointer",
                active
                  ? "border-[#1b365d] bg-[#1b365d] text-white shadow-sm"
                  : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070] hover:bg-[#f2ece0]",
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VOCABULARY */}
      {activeTab === "vocab" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d5c7ad] bg-[#fffdf8] p-4">
            <div>
              <p className="text-sm font-bold text-[#10223d]">
                Từ vựng học thuật trọng tâm của bài
              </p>
              <p className="text-xs text-[#556070]">
                Nạp toàn bộ từ vựng của bài này vào hệ thống FSRS-5 để ôn ngắt quãng nhớ lâu.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {session?.accessToken ? (
                <Button
                  variant="emerald"
                  size="sm"
                  disabled={bulkSrsMutation.isPending}
                  onClick={() => bulkSrsMutation.mutate()}
                >
                  <Layers className="h-4 w-4" /> Nạp cả bài vào FSRS
                </Button>
              ) : (
                <Link href="/login">
                  <Button variant="outline" size="sm">Đăng nhập để nạp FSRS</Button>
                </Link>
              )}
              <Link href="/phonics">
                <Button variant="outline" size="sm">Tra 44 âm IPA</Button>
              </Link>
            </div>
          </div>

          {srsNotice && (
            <div className="rounded-xl border border-[#1f4e3d]/40 bg-[#1f4e3d]/10 px-4 py-2.5 text-xs font-bold text-[#1f4e3d]">
              {srsNotice}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {lesson.vocabulary.map((v) => (
              <Card key={v.id}>
                <CardContent className="space-y-2.5 pt-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-editorial text-xl font-bold text-[#10223d]">
                          {v.word}
                        </h3>
                        <Badge variant="teal">{v.partOfSpeech}</Badge>
                        {v.cefrTag && <Badge variant="gold">{v.cefrTag}</Badge>}
                      </div>
                      <p className="font-ipa mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8b2635]">
                        <span className="whitespace-nowrap">UK {v.phoneticUk}</span>
                        {v.phoneticUs && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="whitespace-nowrap">US {v.phoneticUs}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <SpeakButton text={v.word} accent="en-GB" label="UK" size="xs" />
                      <SpeakButton text={v.word} accent="en-US" label="US" size="xs" />
                    </div>
                  </div>

                  <p className="text-sm font-bold text-[#1f4e3d]">{v.meaningVi}</p>

                  {v.collocations && (
                    <p className="rounded-lg bg-[#f7f4ec] px-3 py-1.5 text-xs text-[#162032]">
                      <strong className="text-[#1b365d]">Collocations:</strong> {v.collocations}
                    </p>
                  )}
                  {v.wordFamily && (
                    <p className="text-xs text-[#556070]">
                      <strong>Word Family:</strong> {v.wordFamily}
                    </p>
                  )}
                  {v.exampleEn && (
                    <div className="border-t border-[#e8dec9] pt-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-[#162032]">{v.exampleEn}</p>
                        <SpeakButton text={v.exampleEn} accent={accent} size="xs" />
                      </div>
                      {v.exampleVi && (
                        <p className="mt-1 text-[#556070]">{v.exampleVi}</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: GRAMMAR & DIALOGUES/PASSAGE */}
      {activeTab === "grammar" && (
        <div className="space-y-6">
          {lesson.grammar.map((g) => (
            <Card key={g.id} className="border-b-[#a67c2e]">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="gold">Ngữ pháp 4 tầng</Badge>
                  {g.structure && (
                    <span className="font-ipa rounded-lg bg-[#f7f4ec] px-2.5 py-1 text-xs font-semibold text-[#1b365d]">
                      {g.structure}
                    </span>
                  )}
                </div>
                <CardTitle className="mt-1">{g.pattern}</CardTitle>
                <p className="text-sm font-semibold text-[#1f4e3d]">{g.meaningVi}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-4 text-xs leading-relaxed whitespace-pre-line text-[#162032] sm:text-sm">
                  {g.explanation}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold tracking-wider text-[#8b2635] uppercase">
                    Ví dụ chuẩn IELTS
                  </p>
                  {g.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-[#e4dac5] bg-white p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#10223d]">{ex.en}</p>
                        <p className="mt-0.5 text-xs text-[#556070]">{ex.vi}</p>
                        {ex.note && (
                          <p className="mt-1 text-[11px] font-medium text-[#a67c2e]">
                            ✦ {ex.note}
                          </p>
                        )}
                      </div>
                      <SpeakButton text={ex.en} accent={accent} label="Nghe" size="xs" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Dialogues */}
          {lesson.content.dialogues?.map((scene) => (
            <Card key={scene.id}>
              <CardHeader>
                <Badge variant="teal">Hội thoại mẫu IELTS</Badge>
                <CardTitle>{scene.title}</CardTitle>
                <p className="text-xs text-[#556070]">{scene.context}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                {scene.lines.map((line, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#e8dec9] bg-[#faf7f0] p-3.5"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#1b365d]">
                        {line.speaker}:
                      </span>
                      <p className="mt-0.5 text-sm font-medium text-[#162032]">
                        {line.textEn}
                      </p>
                      <p className="mt-1 text-xs text-[#556070]">{line.meaningVi}</p>
                    </div>
                    <SpeakButton
                      text={line.textEn}
                      accent={accent}
                      gender={line.gender ?? "female"}
                      size="xs"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}

          {/* Mini Academic Passage */}
          {lesson.content.passage && (
            <Card>
              <CardHeader>
                <Badge variant="navy">{lesson.content.passage.topicTag}</Badge>
                <CardTitle>{lesson.content.passage.titleEn}</CardTitle>
                <p className="text-xs font-medium text-[#556070]">
                  {lesson.content.passage.titleVi}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {lesson.content.passage.paragraphs.map((p, i) => (
                  <div key={i} className="space-y-2 rounded-xl bg-[#faf7f0] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-editorial text-base leading-relaxed text-[#10223d]">
                        {p.en}
                      </p>
                      <SpeakButton text={p.en} accent={accent} size="xs" />
                    </div>
                    <p className="border-t border-[#e4dac5] pt-2 text-xs leading-relaxed text-[#556070]">
                      {p.vi}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: INTERACTIVE EXERCISES & LESSON QUIZ */}
      {activeTab === "quiz" && (
        <div className="space-y-5">
          {lesson.lessonTest && (
            <Card className="border-2 border-[#8b2635]/40 bg-[#fffdf8]">
              <CardContent className="flex flex-col items-start justify-between gap-4 pt-5 sm:flex-row sm:items-center">
                <div>
                  <Badge variant="burgundy">Đề kiểm tra cuối Unit</Badge>
                  <h3 className="font-editorial mt-1 text-lg font-bold text-[#10223d]">
                    {lesson.lessonTest.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#556070]">
                    {lesson.lessonTest._count.questions} câu hỏi · Thời gian{" "}
                    {Math.round(lesson.lessonTest.timeLimit / 60)} phút · Chấm điểm & ước tính Band ngay.
                  </p>
                </div>
                <Link href={`/quiz/${lesson.lessonTest.id}`}>
                  <Button variant="burgundy">
                    Vào làm bài kiểm tra <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {lesson.grammar.flatMap((g) => g.exercises ?? []).map((ex, idx) => {
            const graded = exerciseAnswers[ex.id];
            return (
              <Card key={ex.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex items-center justify-between">
                    <Badge variant="navy">Bài tập #{idx + 1}</Badge>
                    {ex.hint && (
                      <span className="text-[11px] text-[#556070]">
                        Gợi ý: {ex.hint}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#10223d]">{ex.prompt}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ex.options.map((opt) => {
                      const picked = graded?.selected === opt;
                      const isRightOpt = graded && opt === graded.correctAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => void handleCheckExercise(ex.id, opt)}
                          className={cn(
                            "rounded-xl border-[1.5px] px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer",
                            !graded &&
                              "border-[#d5c7ad] bg-[#fffdf8] hover:border-[#1b365d] hover:bg-[#f2ece0]",
                            isRightOpt &&
                              "border-[#1f4e3d] bg-[#1f4e3d]/12 text-[#1f4e3d]",
                            graded &&
                              picked &&
                              !graded.isCorrect &&
                              "border-[#8b2635] bg-[#8b2635]/10 text-[#8b2635]",
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {graded && (
                    <div
                      className={cn(
                        "rounded-xl p-3 text-xs leading-relaxed",
                        graded.isCorrect
                          ? "bg-[#1f4e3d]/10 text-[#1f4e3d]"
                          : "bg-[#8b2635]/10 text-[#8b2635]",
                      )}
                    >
                      <strong>{graded.isCorrect ? "Chính xác! " : `Đáp án đúng: ${graded.correctAnswer}. `}</strong>
                      {graded.explanation}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* TAB 4: EXAMINER TIP & COMMENTS */}
      {activeTab === "discuss" && (
        <div className="space-y-5">
          {lesson.content.examinerTip && (
            <Card className="border-l-4 border-l-[#a67c2e]">
              <CardContent className="flex items-start gap-3 pt-5">
                <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[#a67c2e]" />
                <div>
                  <h3 className="font-editorial text-base font-bold text-[#10223d]">
                    IELTS Examiner Tip
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#162032]">
                    {lesson.content.examinerTip}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Thảo luận & Ghi chú học viên</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {session?.accessToken ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (commentBody.trim()) commentMutation.mutate();
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Đặt câu hỏi hoặc chia sẻ câu ví dụ IELTS của bạn..."
                    className="flex-1 rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] px-3.5 py-2 text-sm focus:border-[#1b365d] focus:outline-none"
                  />
                  <Button
                    type="submit"
                    disabled={!commentBody.trim() || commentMutation.isPending}
                  >
                    <Send className="h-4 w-4" /> Gửi
                  </Button>
                </form>
              ) : (
                <p className="text-xs text-[#556070]">
                  <Link href="/login" className="font-bold text-[#1b365d] underline">
                    Đăng nhập
                  </Link>{" "}
                  để tham gia thảo luận cùng cộng đồng học viên.
                </p>
              )}

              <div className="space-y-3">
                {lesson.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#e8dec9] bg-[#faf7f0] p-3.5 text-sm"
                  >
                    <div className="flex items-center justify-between text-xs text-[#556070]">
                      <strong className="text-[#10223d]">
                        {c.user.name || "Học viên"}
                      </strong>
                      <span>{new Date(c.createdAt).toLocaleDateString("vi-VN")}</span>
                    </div>
                    <p className="mt-1 text-[#162032]">{c.body}</p>
                  </div>
                ))}
                {lesson.comments.length === 0 && (
                  <p className="text-xs text-[#556070]">
                    Chưa có bình luận nào cho Unit này — hãy là người mở màn!
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Next Lessons Navigation */}
      {lesson.nextLessons && lesson.nextLessons.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d5c7ad] bg-[#fffdf8] p-4">
          <span className="text-xs font-bold text-[#556070]">Bài học tiếp theo:</span>
          <div className="flex flex-wrap gap-2">
            {lesson.nextLessons.map((nl) => (
              <Link key={nl.id} href={`/lessons/${nl.slug}`}>
                <Button variant="outline" size="sm">
                  Unit {String(nl.order).padStart(2, "0")}: {nl.title.replace(/^Unit \d+:\s*/i, "")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
