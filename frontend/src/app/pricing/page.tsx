"use client";

import Link from "next/link";
import { Heart, Lock, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PricingPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <EditorialSectionHeader
          eyebrow="Free Access · Community Supported"
          title="ELlearn Pro đang tạm khóa"
          subtitle="Toàn bộ lộ trình IELTS Foundation → Band 8.0+, FSRS Flashcard, IPA Studio và Coach Oliver hiện được mở miễn phí cho mọi học viên."
          sealText="FREE"
        />

        <Card className="border-2 border-[#1f4e3d]/40 bg-[#1f4e3d]/8">
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-start gap-3 text-sm text-[#162032]">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#8b2635]" />
              <div>
                <p className="font-bold text-[#10223d]">
                  Chức năng nâng cấp gói ELlearn Pro hiện đã được tạm khóa
                </p>
                <p className="mt-1 text-xs text-[#4b4439]">
                  Bạn không cần trả phí để mở khóa bài học hay đề thi. Nếu yêu thích dự án và
                  muốn hỗ trợ tác giả duy trì server & AI quota, bạn có thể ghé trang Ủng hộ
                  (Donate).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/courses">
                <Button variant="emerald">
                  <Sparkles className="mr-1.5 h-4 w-4" />
                  Vào học miễn phí ngay
                </Button>
              </Link>
              <Link href="/donate">
                <Button variant="burgundy">
                  <Heart className="mr-1.5 h-4 w-4" />
                  Ủng hộ nhà phát triển
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
