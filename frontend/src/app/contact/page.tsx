"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Mail, MessageSquarePlus, Send, Star } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/api-client";
import { CONTACT_EMAIL } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type FeedbackCategory = "BUG" | "FEATURE" | "CONTENT" | "UI" | "OTHER";

const CATEGORIES: { value: FeedbackCategory; label: string }[] = [
  { value: "FEATURE", label: "Đề xuất tính năng" },
  { value: "BUG", label: "Báo lỗi kỹ thuật" },
  { value: "CONTENT", label: "Góp ý học liệu IELTS" },
  { value: "UI", label: "Giao diện / Tốc độ" },
  { value: "OTHER", label: "Khác" },
];

export default function ContactPage() {
  const { data: session } = useSession();
  const [category, setCategory] = useState<FeedbackCategory>("FEATURE");
  const [rating, setRating] = useState<number>(5);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftEmail, setDraftEmail] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const name = draftName ?? session?.user?.name ?? "";
  const email = draftEmail ?? session?.user?.email ?? "";

  const submitMutation = useMutation({
    mutationFn: () =>
      apiPost<{ id: string; messageVi: string }>(
        "/feedback",
        {
          category,
          rating,
          name: name.trim() || undefined,
          email: email.trim() || undefined,
          pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
          message: message.trim(),
        },
        session?.accessToken,
      ),
    onSuccess: (res) => {
      setSubmittedNote(
        res.data?.messageVi ||
          "Cảm ơn bạn đã gửi góp ý! Đội ngũ ELlearn đã ghi nhận.",
      );
      setMessage("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) return;
    setSubmittedNote(null);
    submitMutation.mutate();
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <EditorialSectionHeader
          eyebrow="User Feedback & Support"
          title="Gửi Góp ý & Liên hệ ELlearn IELTS"
          subtitle="Mọi góp ý về bài học, đề xuất tính năng mới hay báo lỗi đều được lưu trực tiếp tới đội ngũ phát triển để cải thiện nền tảng mỗi ngày."
          sealText="FEED"
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageSquarePlus className="h-5 w-5 text-[#1b365d]" />
              Biểu mẫu Góp ý (Feedback)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10223d]">
                  Chủ đề góp ý
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setCategory(item.value)}
                      className={cn(
                        "rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                        category === item.value
                          ? "border-[#1b365d] bg-[#1b365d] text-white"
                          : "border-[#d5c7ad] bg-[#faf7f0] text-[#556070] hover:border-[#1b365d]",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Star Rating */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10223d]">
                  Mức độ hài lòng của bạn với ELlearn
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="rounded-lg p-1 transition hover:scale-110 cursor-pointer"
                      aria-label={`${star} sao`}
                    >
                      <Star
                        className={cn(
                          "h-6 w-6",
                          star <= rating
                            ? "fill-[#d5a12a] text-[#a67c2e]"
                            : "text-[#cfc3ab]",
                        )}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-[#556070]">
                    {rating} / 5 sao
                  </span>
                </div>
              </div>

              {/* Optional Name & Email */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#10223d]">
                    Tên của bạn (tùy chọn)
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="VD: Minh Anh"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#10223d]">
                    Email liên hệ lại (tùy chọn)
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    placeholder="ban@email.com"
                  />
                </div>
              </div>

              {/* Message */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#10223d]">
                  Nội dung góp ý / mô tả lỗi chi tiết *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Chia sẻ điều bạn thích, tính năng muốn có thêm hoặc lỗi bạn vừa gặp..."
                  className="w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] p-3 text-sm text-[#162032] placeholder:text-[#7c8594] focus:border-[#1b365d] focus:outline-none"
                />
              </div>

              {submittedNote && (
                <div className="flex items-start gap-2 rounded-xl border border-[#1f4e3d]/35 bg-[#1f4e3d]/10 p-3 text-xs font-semibold text-[#1f4e3d]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submittedNote}</span>
                </div>
              )}

              {submitMutation.isError && (
                <p className="rounded-xl border border-[#8b2635]/35 bg-[#8b2635]/10 p-3 text-xs text-[#8b2635]">
                  {submitMutation.error instanceof Error
                    ? submitMutation.error.message
                    : "Không gửi được góp ý lúc này. Vui lòng thử lại."}
                </p>
              )}

              <Button
                type="submit"
                variant="emerald"
                size="lg"
                disabled={message.trim().length < 5 || submitMutation.isPending}
              >
                <Send className="mr-1.5 h-4 w-4" />
                {submitMutation.isPending ? "Đang gửi..." : "Gửi góp ý cho Admin"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5 text-xs text-[#556070]">
            <p className="flex items-center gap-2 text-sm text-[#162032]">
              <Mail className="h-4 w-4 text-[#1b365d]" />
              <strong>Email hỗ trợ trực tiếp:</strong> {CONTACT_EMAIL}
            </p>
            <span>Phản hồi trong vòng 24 giờ làm việc (Thứ 2 – Thứ 7, UTC+7)</span>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
