"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, CheckCircle2, Sparkles } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api-client";
import { DailyStudyPlanCard } from "@/components/english/DailyStudyPlanCard";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  LearnerWeaknessSummary,
  PersonalizedDailyPlan,
  ProgressSummary,
  RemedialDrillResponse,
} from "@/types";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { data: session } = useSession();
  const [drill, setDrill] = useState<RemedialDrillResponse | null>(null);
  const [drillPicks, setDrillPicks] = useState<Record<string, string>>({});

  const { data: progressRes } = useQuery({
    queryKey: ["dashboard-progress"],
    queryFn: () =>
      apiGet<ProgressSummary>("/progress/summary", session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  const { data: planRes } = useQuery({
    queryKey: ["dashboard-daily-plan"],
    queryFn: () =>
      apiGet<PersonalizedDailyPlan>("/progress/daily-plan", session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  const { data: weakRes } = useQuery({
    queryKey: ["dashboard-weaknesses"],
    queryFn: () =>
      apiGet<LearnerWeaknessSummary>("/ai/weaknesses", session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  const drillMutation = useMutation({
    mutationFn: () =>
      apiPost<RemedialDrillResponse>(
        "/ai/remedial-drill",
        { count: 6 },
        session?.accessToken,
      ),
    onSuccess: (r) => {
      setDrill(r.data);
      setDrillPicks({});
    },
  });

  if (!session?.accessToken) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-4 py-10 text-center">
          <h2 className="font-editorial text-2xl font-bold text-[#10223d]">
            Đăng nhập để mở Dashboard Cá nhân hóa
          </h2>
          <p className="text-xs text-[#556070]">
            Theo dõi biểu đồ 7 ngày, lộ trình 120 phút/ngày và trợ lý AI phân tích lỗ hổng kiến thức.
          </p>
          <Link href="/login">
            <Button>Đăng nhập ngay</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const progress = progressRes?.data;
  const weaknesses = weakRes?.data;

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Personal IELTS Command Center"
        title={`Xin chào, ${session.user?.name || "Học viên"}!`}
        subtitle="Tổng quan năng lực, phân tích điểm yếu FSRS/Quiz và kế hoạch 120 phút/ngày từ Coach Oliver."
        sealText="DB"
      />

      {planRes?.data && <DailyStudyPlanCard plan={planRes.data} />}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* 7-Day Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Hoạt động ôn tập 7 ngày qua</CardTitle>
            <p className="text-xs text-[#556070]">
              Số thẻ FSRS đã ôn & Điểm trung bình bài kiểm tra theo ngày.
            </p>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progress?.weeklyChart ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4dac5" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#556070" }} />
                <YAxis tick={{ fontSize: 11, fill: "#556070" }} />
                <Tooltip />
                <Bar dataKey="reviewed" name="Thẻ FSRS" fill="#1b365d" radius={[6, 6, 0, 0]} />
                <Bar dataKey="quizAvg" name="Điểm Quiz (%)" fill="#1f4e3d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Coach Oliver Weakness Coach */}
        <Card className="border-b-[#8b2635]">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="burgundy">AI Weakness Coach</Badge>
              <Button
                variant="burgundy"
                size="sm"
                disabled={drillMutation.isPending}
                onClick={() => drillMutation.mutate()}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {drillMutation.isPending ? "Đang tạo..." : "Tạo bài vá lỗ hổng"}
              </Button>
            </div>
            <CardTitle className="mt-1">Phân tích Lỗ hổng Cá nhân</CardTitle>
            <p className="text-xs text-[#556070]">
              {weaknesses?.focusAdviceVi || "Đang phân tích dữ liệu học tập của bạn..."}
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(weaknesses?.topWeaknesses ?? []).length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl bg-[#1f4e3d]/10 p-3.5 text-xs font-semibold text-[#1f4e3d]">
                <CheckCircle2 className="h-4 w-4" /> Chưa ghi nhận lỗ hổng nào đáng lo ngại!
              </div>
            ) : (
              weaknesses?.topWeaknesses.slice(0, 5).map((w, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#10223d]">
                      <AlertCircle className="h-3.5 w-3.5 text-[#8b2635]" />
                      {w.title}
                    </span>
                    <Badge variant={w.kind === "vocab" ? "green" : "gold"}>
                      {w.kind}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[#162032]">{w.subtitle}</p>
                  <p className="mt-0.5 text-[11px] text-[#8b2635]">{w.reason}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Remedial Drill Panel */}
      {drill && (
        <Card className="border-2 border-[#8b2635]/40">
          <CardHeader>
            <Badge variant="burgundy">Bài luyện Vá lỗ hổng Cá nhân hóa</Badge>
            <CardTitle>{drill.title}</CardTitle>
            <p className="text-xs text-[#556070]">{drill.focusSummaryVi}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {drill.items.map((item, idx) => {
              const picked = drillPicks[item.id];
              return (
                <div
                  key={item.id}
                  className="space-y-2 rounded-xl border border-[#e4dac5] bg-white p-4 text-xs"
                >
                  <p className="text-sm font-bold text-[#10223d]">
                    {idx + 1}. {item.prompt}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {item.options.map((opt) => {
                      const isRight = picked && opt === item.correctAnswer;
                      const isWrong = picked === opt && opt !== item.correctAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setDrillPicks((p) => ({ ...p, [item.id]: opt }))
                          }
                          className={cn(
                            "rounded-xl border px-3 py-2 text-left font-semibold cursor-pointer",
                            !picked && "border-[#d5c7ad] hover:border-[#1b365d]",
                            isRight && "border-[#1f4e3d] bg-[#1f4e3d]/15 text-[#1f4e3d]",
                            isWrong && "border-[#8b2635] bg-[#8b2635]/12 text-[#8b2635]",
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked && (
                    <p className="text-[#556070]">💡 {item.explanation}</p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
