import { AppShell } from "@/components/app-shell";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Card, CardContent } from "@/components/ui/card";
import { CONTACT_EMAIL } from "@/lib/site-config";

export default function TermsPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <EditorialSectionHeader
          eyebrow="Legal & Policies"
          title="Điều khoản Dịch vụ & Chính sách Người dùng"
          subtitle="Tuân thủ pháp luật Việt Nam về giao dịch điện tử và bảo vệ dữ liệu cá nhân."
        />
        <Card>
          <CardContent className="space-y-4 pt-6 text-sm leading-relaxed text-[#162032]">
            <section>
              <h3 className="font-editorial text-base font-bold text-[#10223d]">
                1. Phạm vi dịch vụ ELlearn IELTS
              </h3>
              <p className="mt-1 text-xs text-[#556070]">
                ELlearn IELTS cung cấp học liệu luyện thi IELTS Foundation đến Band 8.0+, bảng 44 âm IPA, gốc từ Latin–Hy Lạp, cụm động từ, FSRS Flashcard và Gia sư Coach Oliver AI.
              </p>
            </section>
            <section>
              <h3 className="font-editorial text-base font-bold text-[#10223d]">
                2. Quyền xóa dữ liệu & Bộ nhớ AI
              </h3>
              <p className="mt-1 text-xs text-[#556070]">
                Học viên có toàn quyền chỉnh sửa hoặc xóa sạch bộ nhớ Coach Oliver AI và xóa vĩnh viễn tài khoản ngay trong mục Cài đặt (`/settings`).
              </p>
            </section>
            <section>
              <h3 className="font-editorial text-base font-bold text-[#10223d]">
                3. Hỗ trợ & Liên hệ
              </h3>
              <p className="mt-1 text-xs text-[#556070]">
                Mọi yêu cầu hỗ trợ xin gửi về <strong>{CONTACT_EMAIL}</strong> (phản hồi trong 24 giờ làm việc).
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
