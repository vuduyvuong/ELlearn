import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  return (
    <AppShell>
      <Card className="mx-auto my-12 max-w-lg text-center">
        <CardContent className="space-y-4 py-10">
          <p className="font-editorial text-5xl font-bold text-[#8b2635]">404</p>
          <h1 className="font-editorial text-2xl font-bold text-[#10223d]">
            Không tìm thấy trang bạn yêu cầu
          </h1>
          <p className="text-xs text-[#556070]">
            Đường dẫn có thể đã thay đổi. Quay về trang chủ ELlearn IELTS để tiếp tục luyện tập nhé!
          </p>
          <Link href="/">
            <Button>Về trang chủ</Button>
          </Link>
        </CardContent>
      </Card>
    </AppShell>
  );
}
