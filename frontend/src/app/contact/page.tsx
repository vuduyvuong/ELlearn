import { AppShell } from "@/components/app-shell";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Card, CardContent } from "@/components/ui/card";
import { CONTACT_EMAIL } from "@/lib/site-config";

export default function ContactPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <EditorialSectionHeader
          eyebrow="Support & Contact"
          title="Liên hệ Đội ngũ ELlearn IELTS"
          subtitle="Gửi góp ý học liệu, báo lỗi kỹ thuật hoặc hợp tác giảng dạy IELTS."
        />
        <Card>
          <CardContent className="space-y-3 pt-6 text-sm text-[#162032]">
            <p>
              <strong>Email hỗ trợ:</strong> {CONTACT_EMAIL}
            </p>
            <p className="text-xs text-[#556070]">
              Thời gian phản hồi dự kiến: trong vòng 24 giờ làm việc (Thứ 2 – Thứ 7, múi giờ Việt Nam UTC+7).
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
