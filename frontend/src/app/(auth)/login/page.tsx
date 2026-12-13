"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { OxfordCrestIcon } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const SHOW_DEV_DEMO_HINT = process.env.NODE_ENV !== "production";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <Link href="/">
            <OxfordCrestIcon className="h-12 w-12" />
          </Link>
          <CardTitle className="mt-2 text-2xl">Đăng nhập ELlearn IELTS</CardTitle>
          <p className="text-xs text-[#556070]">
            Tiếp tục chuỗi Streak &amp; lịch ôn FSRS-5 của bạn
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label htmlFor="login-email" className="text-xs font-bold text-[#10223d]">
                Email
              </label>
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@email.com"
                className="mt-1"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-bold text-[#10223d]">
                  Mật khẩu
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-semibold text-[#1b365d] hover:underline"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative mt-1">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#556070] hover:text-[#10223d] cursor-pointer"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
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

          {SHOW_DEV_DEMO_HINT && (
            <div className="rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-3 text-[11px] text-[#556070]">
              <p className="font-bold text-[#10223d]">Tài khoản mẫu (chỉ hiện ở môi trường Dev):</p>
              <button
                type="button"
                onClick={() => {
                  setEmail("hocvien@ellearn.vn");
                  setPassword("Student123!");
                }}
                className="mt-1 font-semibold text-[#1b365d] underline cursor-pointer"
              >
                Điền nhanh Học viên mẫu
              </button>
            </div>
          )}

          <p className="text-center text-xs text-[#556070]">
            Chưa có tài khoản?{" "}
            <Link href="/register" className="font-bold text-[#1b365d] underline">
              Đăng ký miễn phí
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
