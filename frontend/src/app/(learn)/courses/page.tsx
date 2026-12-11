"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, CheckCircle2, Lock, PenLine } from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import {
  EditorialSectionHeader,
  WaxSealStamp,
} from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Course, IeltsLevel } from "@/types";
import { cn } from "@/lib/utils";

export default function CoursesPage() {
  const [filterLevel, setFilterLevel] = useState<IeltsLevel | "ALL">("ALL");

  const { data: res, isLoading, isError } = useQuery({
    queryKey: ["courses-all"],
    queryFn: () => apiGet<Course[]>("/courses"),
  });

  const courses = (res?.data ?? []).filter(
    (c) => filterLevel === "ALL" || c.level === filterLevel,
  );

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="IELTS Academic Curriculum"
        title="Lộ trình 5 Cấp độ: Foundation → Band 8.0+"
        subtitle="Mỗi bài học được biên soạn chuẩn hóa gồm 4 trụ cột: Từ vựng IPA UK/US & Collocations · Ngữ pháp 4 tầng · Hội thoại/Đọc hiểu Academic · Kiểm tra cuối Unit."
        sealText="8.0+"
        action={
          <Link href="/phonics">
            <Button variant="burgundy" size="sm">
              Vào Phonics & 44 Âm IPA <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterLevel("ALL")}
          className={cn(
            "rounded-xl border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer",
            filterLevel === "ALL"
              ? "border-[#1b365d] bg-[#1b365d] text-white"
              : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070] hover:bg-[#f2ece0]",
          )}
        >
          Tất cả 5 cấp độ
        </button>
        {ALL_IELTS_LEVELS.map((lvl) => {
          const meta = IELTS_LEVEL_INFO[lvl];
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => setFilterLevel(lvl)}
              className={cn(
                "rounded-xl border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer",
                filterLevel === lvl
                  ? "border-[#1b365d] bg-[#1b365d] text-white"
                  : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070] hover:bg-[#f2ece0]",
              )}
            >
              {meta.shortLabel} ({meta.bandRange})
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-[#efe7d6]" />
          ))}
        </div>
      ) : isError ? (
        <Card className="border-2 border-[#8b2635]/40 bg-[#8b2635]/6">
          <CardContent className="space-y-2 py-6 text-sm">
            <h3 className="font-editorial text-lg font-bold text-[#8b2635]">
              Chưa kết nối được tới Backend API (http://localhost:3001)
            </h3>
            <p className="text-xs leading-relaxed text-[#162032]">
              Trang Frontend đang chạy ở cổng 3000 nhưng Backend NestJS chưa được khởi động hoặc PostgreSQL chưa được seed dữ liệu. Hãy mở terminal trong thư mục <code className="rounded bg-white px-1.5 py-0.5 font-ipa">english-app/backend</code>, cập nhật <code className="rounded bg-white px-1.5 py-0.5 font-ipa">DATABASE_URL</code> trong <code className="rounded bg-white px-1.5 py-0.5 font-ipa">.env</code> rồi chạy:
            </p>
            <pre className="overflow-x-auto rounded-xl bg-[#10223d] p-3 font-ipa text-xs text-[#f7f4ec]">
{`npx prisma db push
npx prisma db seed
npm run start:dev`}
            </pre>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {courses.map((course) => {
            const meta = IELTS_LEVEL_INFO[course.level];
            return (
              <section key={course.id} className="space-y-4">
                <div className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <WaxSealStamp text={meta.sealMark} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="navy">{meta.bandRange}</Badge>
                        <Badge variant="gold">CEFR {meta.cefr}</Badge>
                      </div>
                      <h2 className="font-editorial mt-1 text-xl font-bold text-[#10223d]">
                        {course.title}
                      </h2>
                      <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#556070] sm:text-sm">
                        {course.description}
                      </p>
                    </div>
                  </div>
                  <Link href={`/ielts/${course.level}`} className="shrink-0">
                    <Button variant="outline" size="sm">
                      Đề thi {meta.shortLabel}
                    </Button>
                  </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {course.lessons.map((lesson) => (
                    <Link key={lesson.id} href={`/lessons/${lesson.slug}`}>
                      <Card className="h-full hover:border-[#1b365d]/60">
                        <CardContent className="flex h-full flex-col justify-between pt-5">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <Badge variant="teal">
                                Unit {String(lesson.order).padStart(2, "0")}
                              </Badge>
                              {lesson.isPro ? (
                                <Badge variant="gold">
                                  <Lock className="h-3 w-3" /> Pro (Free Launch)
                                </Badge>
                              ) : (
                                <Badge variant="green">
                                  <CheckCircle2 className="h-3 w-3" /> Miễn phí
                                </Badge>
                              )}
                            </div>
                            <h3 className="font-editorial mt-2.5 text-base font-bold text-[#10223d]">
                              {lesson.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#556070]">
                              {lesson.summary}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-[#e8dec9] pt-3 text-xs font-semibold text-[#556070]">
                            <div className="flex items-center gap-3">
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="h-3.5 w-3.5 text-[#1f4e3d]" />
                                {lesson._count?.vocabulary ?? 0} từ
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <PenLine className="h-3.5 w-3.5 text-[#a67c2e]" />
                                {lesson._count?.grammar ?? 0} ngữ pháp
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[#1b365d]">
                              Mở bài <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
