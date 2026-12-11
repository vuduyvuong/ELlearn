"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Check, Crown, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { apiGet } from "@/lib/api-client";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProPlanOption } from "@/types";
import { formatVnd } from "@/lib/utils";

export default function PricingPage() {
  const { data: cfgRes } = useQuery({
    queryKey: ["billing-config"],
    queryFn: () =>
      apiGet<{ proPaymentsEnabled: boolean; freeLaunchNoticeVi: string }>(
        "/billing/config",
      ),
  });
  const { data: plansRes } = useQuery({
    queryKey: ["billing-plans"],
    queryFn: () => apiGet<ProPlanOption[]>("/billing/plans"),
  });

  const config = cfgRes?.data;
  const plans = plansRes?.data ?? [];

  return (
    <AppShell>
      <div className="space-y-6">
        <EditorialSectionHeader
          eyebrow="ELlearn Pro Membership · VietQR"
          title="Bảng gói ELlearn Pro"
          subtitle="Mở rộng toàn diện lộ trình IELTS Foundation → Band 8.0+, AI Listening Studio & Coach Oliver Voice Roleplay."
          sealText="PRO"
        />

        {config && !config.proPaymentsEnabled && (
          <Card className="border-2 border-[#1f4e3d]/40 bg-[#1f4e3d]/8">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
              <div className="flex items-start gap-2.5 text-sm text-[#1f4e3d]">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <strong>Giai đoạn mở học miễn phí toàn bộ IELTS Foundation → Band 8.0+!</strong>
                  <p className="mt-0.5 text-xs">{config.freeLaunchNoticeVi}</p>
                </div>
              </div>
              <Link href="/courses">
                <Button variant="emerald" size="sm">Vào học miễn phí ngay</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-5 md:grid-cols-3">
          {plans.map((p) => (
            <Card key={p.code} className="flex flex-col justify-between border-b-[#a67c2e]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Crown className="h-5 w-5 text-[#a67c2e]" />
                  {p.badge && <Badge variant="gold">{p.badge}</Badge>}
                </div>
                <CardTitle className="mt-2">{p.name}</CardTitle>
                <p className="font-editorial text-3xl font-bold text-[#10223d]">
                  {formatVnd(p.priceVnd)}
                </p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-5">
                <ul className="space-y-2.5 text-xs text-[#162032]">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1f4e3d]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  variant={p.code === "PRO_YEARLY" ? "gold" : "default"}
                  className="w-full"
                  disabled={!config?.proPaymentsEnabled}
                >
                  {config?.proPaymentsEnabled
                    ? "Nâng cấp qua VietQR"
                    : "Đang mở miễn phí giai đoạn ra mắt"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
