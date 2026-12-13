"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { OxfordCrestIcon } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/api-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setDevResetUrl(null);
    setLoading(true);
    try {
      const res = await apiPost<{
        sent: boolean;
        messageVi: string;
        devResetUrl?: string;
      }>("/auth/forgot-password", { email: email.trim() });
      setSuccessMsg(
        res.data?.messageVi ||
          "Nếu email đã đăng ký, liên kết đặt lại mật khẩu đã được gửi tới hộp thư của bạn.",
      );
      if (res.data?.devResetUrl) {
        setDevResetUrl(res.data.devResetUrl);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không gửi được yêu cầu lúc này. Vui lòng thử lại sau.",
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
          <CardTitle className="mt-2 text-2xl">Quên mật khẩu</CardTitle>
          <p className="text-xs text-[#556070]">
            Nhập email đã đăng ký để nhận liên kết tạo mật khẩu mới (hiệu lực 30 phút)
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label htmlFor="forgot-email" className="text-xs font-bold text-[#10223d]">
                Email tài khoản
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7c8594]" />
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@email.com"
                  className="pl-9"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-[#8b2635]/10 px-3 py-2 text-xs font-semibold text-[#8b2635]">
                {error}
              </p>
            )}

            {successMsg && (
              <div className="space-y-2 rounded-xl border border-[#1f4e3d]/35 bg-[#1f4e3d]/10 p-3 text-xs text-[#1f4e3d]">
                <div className="flex items-start gap-2 font-semibold">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
                {devResetUrl && (
                  <p className="break-all text-[11px]">
                    <strong>DEV Link:</strong>{" "}
                    <a href={devResetUrl} className="underline">
                      {devResetUrl}
                    </a>
                  </p>
                )}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Đang gửi liên kết..." : "Gửi liên kết đặt lại mật khẩu"}
            </Button>
          </form>

          <p className="text-center text-xs text-[#556070]">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 font-bold text-[#1b365d] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Quay lại trang Đăng nhập
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
