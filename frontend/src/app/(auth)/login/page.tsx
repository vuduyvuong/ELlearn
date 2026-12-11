"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { OxfordCrestIcon } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError(res.error);
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <Link href="/">
            <OxfordCrestIcon className="h-12 w-12" />
          </Link>
          <CardTitle className="mt-2 text-2xl">Đăng nhập ELlearn IELTS</CardTitle>
          <p className="text-xs text-[#556070]">
            Tiếp tục chuỗi Streak & lịch ôn FSRS-5 của bạn
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-bold text-[#10223d]">Email</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hocvien@ellearn.vn"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#10223d]">Mật khẩu</label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1"
              />
            </div>
            {error && (
              <p className="rounded-xl bg-[#8b2635]/10 px-3 py-2 text-xs font-semibold text-[#8b2635]">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </Button>
          </form>

          <div className="rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-3 text-[11px] text-[#556070]">
            <p className="font-bold text-[#10223d]">Tài khoản mẫu (sau khi seed):</p>
            <button
              type="button"
              onClick={() => {
                setEmail("hocvien@ellearn.vn");
                setPassword("Student123!");
              }}
              className="mt-1 font-semibold text-[#1b365d] underline cursor-pointer"
            >
              Điền nhanh Học viên: hocvien@ellearn.vn / Student123!
            </button>
          </div>

          <p className="text-center text-xs text-[#556070]">
            Chưa có tài khoản?{" "}
            <Link href="/register" className="font-bold text-[#1b365d] underline">
              Đăng ký miễn phí
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
