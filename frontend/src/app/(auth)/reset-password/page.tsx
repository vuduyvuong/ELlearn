"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { OxfordCrestIcon } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/api-client";

function ResetPasswordInner() {
  const sp = useSearchParams();
  const token = sp.get("token")?.trim() || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError("Thiếu mã xác thực đặt lại mật khẩu. Vui lòng mở đúng liên kết trong email.");
      return;
    }
    if (password.length < 8) {
      setError("Mật khẩu mới cần tối thiểu 8 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiPost<{ reset: boolean; messageVi: string }>(
        "/auth/reset-password",
        { token, password },
      );
      setDoneMsg(
        res.data?.messageVi ||
          "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.",
      );
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
      );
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
          <CardTitle className="mt-2 flex items-center gap-2 text-2xl">
            <KeyRound className="h-5 w-5 text-[#1b365d]" />
            Đặt lại mật khẩu mới
          </CardTitle>
          <p className="text-xs text-[#556070]">
            Tạo mật khẩu mới có ít nhất 8 ký tự cho tài khoản ELlearn IELTS của bạn
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {!token ? (
            <div className="space-y-3 rounded-xl border border-[#8b2635]/35 bg-[#8b2635]/10 p-4 text-center text-xs text-[#8b2635]">
              <p className="font-bold">Liên kết không hợp lệ hoặc thiếu mã xác thực.</p>
              <Link href="/forgot-password">
                <Button variant="outline" size="sm">
                  Yêu cầu liên kết mới
                </Button>
              </Link>
            </div>
          ) : doneMsg ? (
            <div className="space-y-4 rounded-xl border border-[#1f4e3d]/35 bg-[#1f4e3d]/10 p-4 text-center text-xs text-[#1f4e3d]">
              <CheckCircle2 className="mx-auto h-8 w-8" />
              <p className="font-bold">{doneMsg}</p>
              <Link href="/login">
                <Button variant="emerald" className="w-full">
                  Đăng nhập ngay
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-3">
              <div>
                <label htmlFor="new-password" className="text-xs font-bold text-[#10223d]">
                  Mật khẩu mới (tối thiểu 8 ký tự)
                </label>
                <div className="relative mt-1">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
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

              <div>
                <label htmlFor="confirm-password" className="text-xs font-bold text-[#10223d]">
                  Nhập lại mật khẩu mới
                </label>
                <Input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-[#8b2635]/10 px-3 py-2 text-xs font-semibold text-[#8b2635]">
                  {error}
                </p>
              )}

              <Button type="submit" variant="emerald" className="w-full" size="lg" disabled={loading}>
                {loading ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center p-4" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
