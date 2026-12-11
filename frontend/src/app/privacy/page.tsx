import { AppShell } from "@/components/app-shell";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Card, CardContent } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <EditorialSectionHeader
          eyebrow="Privacy Policy · NĐ 13/2023/NĐ-CP"
          title="Chính sách Quyền riêng tư"
          subtitle="Cam kết bảo mật thông tin học viên, mật khẩu băm bcrypt và quyền kiểm soát dữ liệu AI."
        />
        <Card>
          <CardContent className="space-y-3 pt-6 text-xs leading-relaxed text-[#556070]">
            <p>
              • Chúng tôi chỉ lưu trữ thông tin cần thiết để đồng bộ tiến độ bài học, lịch ôn FSRS và kết quả luyện đề của bạn.
            </p>
            <p>
              • Mật khẩu được mã hóa một chiều bằng bcryptjs; dữ liệu thanh toán (nếu bật Pro) không lưu thông tin thẻ ngân hàng.
            </p>
            <p>
              • Bạn có thể xóa toàn bộ hồ sơ bộ nhớ Coach Oliver AI hoặc xóa vĩnh viễn tài khoản bất cứ lúc nào tại trang Cài đặt.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
