"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { apiPost } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { OxfordCrestIcon } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { IeltsLevel } from "@/types";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ieltsLevel, setIeltsLevel] = useState<IeltsLevel>("BAND_6");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      setError("Vui lòng đồng ý với Điều khoản sử dụng & Quyền riêng tư.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await apiPost("/auth/register", { name, email, password, ieltsLevel });
      await signIn("credentials", { email, password, redirect: false });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng ký thất bại");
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
          <CardTitle className="mt-2 text-2xl">Tạo tài khoản ELlearn IELTS</CardTitle>
          <p className="text-xs text-[#556070]">
            Mở khóa miễn phí lộ trình IELTS Foundation → Band 8.0+
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-bold text-[#10223d]">Họ tên</label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Minh Anh"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#10223d]">Email</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#10223d]">Mật khẩu (≥ 6 ký tự)</label>
              <Input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#10223d]">Mục tiêu IELTS hiện tại</label>
              <select
                value={ieltsLevel}
                onChange={(e) => setIeltsLevel(e.target.value as IeltsLevel)}
                className="mt-1 h-10 w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] px-3 text-sm"
              >
                {ALL_IELTS_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {IELTS_LEVEL_INFO[lvl].titleVi} ({IELTS_LEVEL_INFO[lvl].bandRange})
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-start gap-2 text-xs text-[#556070]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Tôi đồng ý với{" "}
                <Link href="/terms" className="font-bold text-[#1b365d] underline">
                  Điều khoản dịch vụ
                </Link>{" "}
                và{" "}
                <Link href="/privacy" className="font-bold text-[#1b365d] underline">
                  Chính sách quyền riêng tư
                </Link>
                .
              </span>
            </label>
            {error && (
              <p className="rounded-xl bg-[#8b2635]/10 px-3 py-2 text-xs font-semibold text-[#8b2635]">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Đang tạo tài khoản..." : "Đăng ký học miễn phí"}
            </Button>
          </form>

          <p className="text-center text-xs text-[#556070]">
            Đã có tài khoản?{" "}
            <Link href="/login" className="font-bold text-[#1b365d] underline">
              Đăng nhập
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
