import { AppShell } from "@/components/app-shell";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Card, CardContent } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <EditorialSectionHeader
          eyebrow="About ELlearn IELTS"
          title="Sứ mệnh của ELlearn IELTS"
          subtitle="Xây dựng thư phòng tự học tiếng Anh chuẩn học thuật, cá nhân hóa sâu sắc dành riêng cho người Việt."
          sealText="EL"
        />
        <Card>
          <CardContent className="space-y-3 pt-6 text-sm leading-relaxed text-[#162032]">
            <p>
              ELlearn IELTS kết hợp thẩm mỹ thư phòng <strong>Oxford Editorial</strong> với công nghệ học tập hiện đại: thuật toán ghi nhớ dài hạn <strong>FSRS-5</strong>, bộ 44 âm IPA chỉ rõ bẫy phát âm người Việt, 30 gốc từ Latin–Hy Lạp, 40 Phrasal Verbs đối chiếu Academic Synonym, Đọc hiểu trích dẫn bằng chứng và Gia sư AI <strong>Coach Oliver</strong>.
            </p>
            <p className="text-xs text-[#556070]">
              Kiến trúc Full-Stack NestJS + Prisma + PostgreSQL + Next.js App Router tốc độ cao, hoạt động mượt trên cả Desktop, Laptop và Điện thoại (hỗ trợ PWA Offline).
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
