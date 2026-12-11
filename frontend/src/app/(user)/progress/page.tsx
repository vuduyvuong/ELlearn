"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api-client";
import {
  EditorialSectionHeader,
  OxfordSticker,
} from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProgressSummary } from "@/types";
import { cn } from "@/lib/utils";

export default function ProgressPage() {
  const { data: session } = useSession();

  const { data: res } = useQuery({
    queryKey: ["progress-full"],
    queryFn: () =>
      apiGet<ProgressSummary>("/progress/summary", session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  if (!session?.accessToken) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-3 py-10 text-center">
          <h2 className="font-editorial text-xl font-bold">Đăng nhập để xem Thành tích Oxford</h2>
          <Link href="/login">
            <Button>Đăng nhập</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const p = res?.data;

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Oxford Scholar Rewards & History"
        title="Tiến độ Học tập & Bộ Huy hiệu Danh dự"
        subtitle="Tích lũy XP qua từng bài học, phiên ôn FSRS và bài kiểm tra để thăng hạng học giả."
        sealText="XP"
      />

      {p?.rewards && (
        <Card className="bg-gradient-to-r from-[#1b365d] to-[#1f4e3d] text-white">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
            <div>
              <Badge variant="gold">Cấp {p.rewards.rankLevel}</Badge>
              <h3 className="font-editorial mt-1 text-2xl font-bold">
                {p.rewards.rankTitle}
              </h3>
              <p className="text-xs text-white/80">
                Tổng XP: {p.rewards.xp} · Oxford Points: {p.rewards.oxfordPoints} · Huy hiệu đã mở: {p.rewards.unlockedCount}/{p.rewards.totalBadges}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#f7e2b5]">Mục tiêu thăng hạng tiếp theo</p>
              <p className="font-editorial text-2xl font-bold">
                {p.rewards.nextRankXp} XP
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {(p?.rewards?.badges ?? []).map((b) => (
          <Card
            key={b.id}
            className={cn(!b.unlocked && "opacity-75 grayscale-[40%]")}
          >
            <CardContent className="space-y-3 pt-5">
              <div className="flex items-center justify-between">
                <OxfordSticker id={b.stickerId} />
                <Badge variant={b.unlocked ? "green" : "outline"}>
                  {b.unlocked ? "Đã mở khóa" : `${b.progress}/${b.target}`}
                </Badge>
              </div>
              <div>
                <h4 className="font-editorial text-base font-bold text-[#10223d]">
                  {b.title}
                </h4>
                <p className="mt-1 text-xs text-[#556070]">{b.desc}</p>
              </div>
              <p className="text-[11px] font-bold text-[#a67c2e]">
                +{b.rewardXp} XP · +{b.rewardPoints} Points
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lịch sử Bài kiểm tra gần đây</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {(p?.recentAttempts ?? []).length === 0 ? (
            <p className="text-xs text-[#556070]">Chưa có bài kiểm tra nào được nộp.</p>
          ) : (
            p?.recentAttempts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#10223d]">{a.test.title}</p>
                  <p className="text-[#556070]">
                    {a.correctCount}/{a.totalQuestions} câu đúng ·{" "}
                    {new Date(a.finishedAt).toLocaleString("vi-VN")}
                  </p>
                </div>
                <Badge variant={a.score >= 80 ? "green" : "navy"}>
                  {a.score}%
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
