"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Shield, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { ALL_IELTS_LEVELS } from "@/lib/curriculum-meta";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { IeltsLevel, Vocabulary } from "@/types";

interface AdminStats {
  users: number;
  lessons: number;
  vocabulary: number;
  grammar: number;
  phonics: number;
  roots: number;
  phrasals: number;
  readings: number;
  tests: number;
  orders: number;
}

interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  role: "STUDENT" | "ADMIN";
  plan: "FREE" | "PRO";
  ieltsLevel: IeltsLevel;
}

export default function AdminDashboardPage() {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const isAdmin = session?.user?.role === "ADMIN";

  const [newWord, setNewWord] = useState("");
  const [newIpa, setNewIpa] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newLevel, setNewLevel] = useState<IeltsLevel>("BAND_6");

  const { data: statsRes } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => apiGet<AdminStats>("/admin/stats", session?.accessToken),
    enabled: isAdmin,
  });

  const { data: usersRes } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => apiGet<AdminUserRow[]>("/admin/users", session?.accessToken),
    enabled: isAdmin,
  });

  const { data: vocabRes } = useQuery({
    queryKey: ["admin-vocab"],
    queryFn: () => apiGet<Vocabulary[]>("/admin/vocabulary", session?.accessToken),
    enabled: isAdmin,
  });

  const togglePlanMutation = useMutation({
    mutationFn: ({ id, plan }: { id: string; plan: "FREE" | "PRO" }) =>
      apiPatch(`/admin/users/${id}`, { plan }, session?.accessToken),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const toggleRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: "STUDENT" | "ADMIN" }) =>
      apiPatch(`/admin/users/${id}`, { role }, session?.accessToken),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const createVocabMutation = useMutation({
    mutationFn: () =>
      apiPost(
        "/admin/vocabulary",
        {
          word: newWord,
          phoneticUk: newIpa,
          meaningVi: newMeaning,
          level: newLevel,
        },
        session?.accessToken,
      ),
    onSuccess: () => {
      setNewWord("");
      setNewIpa("");
      setNewMeaning("");
      void qc.invalidateQueries({ queryKey: ["admin-vocab"] });
      void qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
  });

  const deleteVocabMutation = useMutation({
    mutationFn: (id: string) =>
      apiDelete(`/admin/vocabulary/${id}`, session?.accessToken),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-vocab"] }),
  });

  return (
    <AppShell>
      {!isAdmin ? (
        <Card className="mx-auto max-w-lg">
          <CardContent className="space-y-3 py-10 text-center">
            <Shield className="mx-auto h-10 w-10 text-[#8b2635]" />
            <h2 className="font-editorial text-xl font-bold text-[#10223d]">
              Khu vực dành riêng cho Quản trị viên (ADMIN)
            </h2>
            <p className="text-xs text-[#556070]">
              Đăng nhập bằng tài khoản admin@ellearn.vn / Admin123! sau khi seed dữ liệu.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <EditorialSectionHeader
            eyebrow="Admin Control Center"
            title="Quản trị Hệ thống ELlearn IELTS"
            subtitle="Theo dõi số liệu học liệu, phân quyền tài khoản học viên và thêm nhanh từ vựng mới."
            sealText="ADM"
          />

          {statsRes?.data && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: "Học viên", val: statsRes.data.users },
                { label: "Bài học", val: statsRes.data.lessons },
                { label: "Từ vựng", val: statsRes.data.vocabulary },
                { label: "Ngữ pháp", val: statsRes.data.grammar },
                { label: "IPA / Roots / PV", val: `${statsRes.data.phonics}/${statsRes.data.roots}/${statsRes.data.phrasals}` },
              ].map((s) => (
                <Card key={s.label}>
                  <CardContent className="pt-4">
                    <p className="text-[11px] font-semibold text-[#556070]">{s.label}</p>
                    <p className="font-editorial text-2xl font-bold text-[#1b365d]">
                      {s.val}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Quick Add Vocab */}
          <Card>
            <CardHeader>
              <CardTitle>Thêm nhanh Từ vựng IELTS</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-5">
              <Input
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Word (VD: catalyst)"
              />
              <Input
                value={newIpa}
                onChange={(e) => setNewIpa(e.target.value)}
                placeholder="IPA (VD: /ˈkætəlɪst/)"
              />
              <Input
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="Nghĩa tiếng Việt"
              />
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as IeltsLevel)}
                className="h-10 rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] px-3 text-sm"
              >
                {ALL_IELTS_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
              <Button
                disabled={!newWord || !newIpa || !newMeaning || createVocabMutation.isPending}
                onClick={() => createVocabMutation.mutate()}
              >
                Thêm từ
              </Button>
            </CardContent>
          </Card>

          {/* Users Table */}
          <Card>
            <CardHeader>
              <CardTitle>Danh sách Tài khoản ({usersRes?.data?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(usersRes?.data ?? []).map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-3 text-xs"
                >
                  <div>
                    <strong className="text-[#10223d]">{u.name || u.email}</strong>{" "}
                    <span className="text-[#556070]">({u.email})</span>
                    <div className="mt-1 flex gap-1.5">
                      <Badge variant="navy">{u.role}</Badge>
                      <Badge variant={u.plan === "PRO" ? "gold" : "outline"}>{u.plan}</Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={session?.user?.email === u.email || toggleRoleMutation.isPending}
                      onClick={() =>
                        toggleRoleMutation.mutate({
                          id: u.id,
                          role: u.role === "ADMIN" ? "STUDENT" : "ADMIN",
                        })
                      }
                    >
                      Đổi sang {u.role === "ADMIN" ? "STUDENT" : "ADMIN"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={togglePlanMutation.isPending}
                      onClick={() =>
                        togglePlanMutation.mutate({
                          id: u.id,
                          plan: u.plan === "PRO" ? "FREE" : "PRO",
                        })
                      }
                    >
                      Đổi sang {u.plan === "PRO" ? "FREE" : "PRO"}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent Vocab */}
          <Card>
            <CardHeader>
              <CardTitle>Kho Từ vựng gần nhất</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {(vocabRes?.data ?? []).slice(0, 12).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-xl border border-[#e4dac5] bg-white p-2.5 text-xs"
                >
                  <div>
                    <strong>{v.word}</strong>{" "}
                    <span className="font-ipa text-[#8b2635]">{v.phoneticUk}</span>
                    <div className="text-[#556070]">{v.meaningVi}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteVocabMutation.mutate(v.id)}
                    className="rounded-lg p-1.5 text-[#8b2635] hover:bg-[#8b2635]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
