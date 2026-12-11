"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Save, Trash2 } from "lucide-react";
import { apiDelete, apiGet, apiPatch } from "@/lib/api-client";
import { ALL_IELTS_LEVELS, IELTS_LEVEL_INFO } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { IeltsLevel, UserProfile } from "@/types";

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftLevel, setDraftLevel] = useState<IeltsLevel | null>(null);
  const [draftHometown, setDraftHometown] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const { data: profileRes } = useQuery({
    queryKey: ["user-me"],
    queryFn: () => apiGet<UserProfile>("/users/me", session?.accessToken),
    enabled: Boolean(session?.accessToken),
  });

  const u = profileRes?.data;
  const name = draftName ?? u?.name ?? "";
  const ieltsLevel = draftLevel ?? u?.ieltsLevel ?? "BAND_6";
  const hometown = draftHometown ?? u?.hometown ?? "";
  const aiMemoryNote = draftNote ?? u?.aiMemoryNote ?? "";

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiPatch(
        "/users/me",
        { name, ieltsLevel, hometown: hometown || null },
        session?.accessToken,
      );
      await apiPatch(
        "/ai/profile",
        { aiMemoryNote: aiMemoryNote || null },
        session?.accessToken,
      );
      await update();
    },
    onSuccess: () => setSavedMsg("Đã lưu hồ sơ & mục tiêu Band IELTS thành công!"),
  });

  const clearMemoryMutation = useMutation({
    mutationFn: () => apiDelete("/ai/profile", session?.accessToken),
    onSuccess: () => {
      setDraftNote("");
      setSavedMsg("Đã xóa sạch bộ nhớ cá nhân của Coach Oliver AI.");
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiDelete("/users/me", session?.accessToken),
    onSuccess: () => void signOut({ callbackUrl: "/" }),
  });

  if (!session?.accessToken) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-3 py-10 text-center">
          <h2 className="font-editorial text-xl font-bold">Vui lòng đăng nhập để mở Cài đặt</h2>
          <Link href="/login">
            <Button>Đăng nhập</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <EditorialSectionHeader
        eyebrow="Account & AI Privacy"
        title="Cài đặt Hồ sơ & Bộ nhớ Coach Oliver AI"
        subtitle="Chỉnh sửa mục tiêu Band IELTS, thông tin cá nhân và quyền riêng tư dữ liệu theo Nghị định 13/2023/NĐ-CP."
      />

      <Card>
        <CardHeader>
          <CardTitle>Thông tin học viên & Mục tiêu Band</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs font-bold text-[#10223d]">Họ tên hiển thị</label>
            <Input value={name} onChange={(e) => setDraftName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold text-[#10223d]">Chặng IELTS mục tiêu</label>
            <select
              value={ieltsLevel}
              onChange={(e) => setDraftLevel(e.target.value as IeltsLevel)}
              className="mt-1 h-10 w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] px-3 text-sm"
            >
              {ALL_IELTS_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {IELTS_LEVEL_INFO[lvl].titleVi} ({IELTS_LEVEL_INFO[lvl].bandRange})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-[#10223d]">
              Quê quán / Nơi sinh sống (giúp Coach Oliver cá nhân hóa Speaking Part 1)
            </label>
            <Input
              value={hometown}
              onChange={(e) => setDraftHometown(e.target.value)}
              placeholder="VD: Hà Nội / TP. Hồ Chí Minh / Đà Nẵng"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#10223d]">
              Ghi nhớ dành cho Coach Oliver AI
            </label>
            <textarea
              rows={3}
              value={aiMemoryNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="VD: Mình đang chuẩn bị thi IELTS tháng 8, hay yếu phần Speaking Part 3 và mạo từ..."
              className="mt-1 w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] p-3 text-sm"
            />
          </div>

          {savedMsg && (
            <p className="rounded-xl bg-[#1f4e3d]/10 px-3 py-2 text-xs font-bold text-[#1f4e3d]">
              {savedMsg}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              <Save className="h-4 w-4" /> Lưu thay đổi
            </Button>
            <Button
              variant="outline"
              onClick={() => clearMemoryMutation.mutate()}
            >
              Xóa bộ nhớ Coach Oliver AI
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#8b2635]/40">
        <CardHeader>
          <CardTitle className="text-[#8b2635]">Xóa tài khoản vĩnh viễn</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-[#556070]">
          <p>
            Thao tác này sẽ xóa toàn bộ lịch sử học tập, thẻ FSRS và kết quả kiểm tra của bạn khỏi hệ thống và không thể hoàn tác.
          </p>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              if (window.confirm("Bạn chắc chắn muốn xóa tài khoản vĩnh viễn?")) {
                deleteAccountMutation.mutate();
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Xóa tài khoản vĩnh viễn
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
