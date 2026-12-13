"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Check, Coffee, Copy, Download, Heart, QrCode, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiGet } from "@/lib/api-client";
import { formatVnd } from "@/lib/utils";
import { buildVietQrPayload, sanitizeVietQrNote } from "@/lib/vietqr";

interface DonatePreset {
  id: string;
  label: string;
  amountVnd: number;
  description: string;
}

interface DonateConfig {
  donateEnabled: boolean;
  proPaymentsEnabled: boolean;
  bankCode: string;
  accountNo: string;
  accountName: string;
  defaultMessage: string;
  presets: DonatePreset[];
}

const FALLBACK_PRESETS: DonatePreset[] = [
  {
    id: "coffee",
    label: "1 ly cà phê sáng",
    amountVnd: 25_000,
    description: "Tiếp thêm năng lượng viết bài học & sửa bug",
  },
  {
    id: "tea",
    label: "Ấm trà Oxford",
    amountVnd: 50_000,
    description: "Hỗ trợ duy trì tên miền & server hàng tháng",
  },
  {
    id: "ai_quota",
    label: "Tài trợ AI & Audio",
    amountVnd: 100_000,
    description: "Mở rộng quota Coach Oliver AI & giọng đọc UK/US",
  },
  {
    id: "patron",
    label: "Nhà bảo trợ ELlearn",
    amountVnd: 200_000,
    description: "Đồng hành phát triển thêm đề thi & tính năng mới",
  },
];

export default function DonatePage() {
  const { data: donateRes, isError } = useQuery({
    queryKey: ["billing-donate"],
    queryFn: () => apiGet<DonateConfig>("/billing/donate"),
  });

  const config = donateRes?.data;
  const presets = config?.presets ?? FALLBACK_PRESETS;
  const bankCode = config?.bankCode ?? "MB";
  const accountNo = config?.accountNo ?? "0832102159";
  const accountName = config?.accountName ?? "CHU TAI KHOAN ELLEARN";
  const defaultMessage = config?.defaultMessage ?? "Ung ho phat trien ELlearn IELTS";

  const [selectedAmount, setSelectedAmount] = useState<number>(50_000);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<"account" | "note" | null>(null);
  const [localQrDataUrl, setLocalQrDataUrl] = useState<string>("");

  const parsedCustomAmount = useMemo(() => {
    const digits = customAmount.replace(/\D/g, "");
    return digits ? Number(digits) : 0;
  }, [customAmount]);

  const isCustomAmountInvalid =
    customAmount.trim().length > 0 &&
    (!Number.isFinite(parsedCustomAmount) || parsedCustomAmount < 10_000);

  const effectiveAmount = useMemo(() => {
    if (customAmount.trim().length > 0) {
      return isCustomAmountInvalid ? 0 : parsedCustomAmount;
    }
    return selectedAmount;
  }, [customAmount, isCustomAmountInvalid, parsedCustomAmount, selectedAmount]);

  const transferNote = useMemo(() => {
    const trimmed = note.trim();
    const raw = trimmed ? `${defaultMessage} - ${trimmed}` : defaultMessage;
    return sanitizeVietQrNote(raw) || "Ung ho ELlearn IELTS";
  }, [defaultMessage, note]);

  const vietQrPayload = useMemo(() => {
    return buildVietQrPayload({
      bankCode,
      accountNo,
      amountVnd: effectiveAmount,
      note: transferNote,
    });
  }, [accountNo, bankCode, effectiveAmount, transferNote]);

  const fallbackQrUrl = useMemo(() => {
    return `https://img.vietqr.io/image/${encodeURIComponent(bankCode)}-${encodeURIComponent(accountNo)}-compact2.png?amount=${effectiveAmount}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(accountName)}`;
  }, [accountName, accountNo, bankCode, effectiveAmount, transferNote]);

  useEffect(() => {
    let cancelled = false;
    if (!vietQrPayload) {
      return () => {
        cancelled = true;
      };
    }

    QRCode.toDataURL(vietQrPayload, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#10223d",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (!cancelled) setLocalQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setLocalQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [vietQrPayload]);

  const qrSrc = (vietQrPayload && localQrDataUrl) || fallbackQrUrl;

  async function copyText(value: string, key: "account" | "note") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API may be unavailable in insecure contexts
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <EditorialSectionHeader
          eyebrow="Community Support · VietQR"
          title="Ủng hộ nhà phát triển ELlearn"
          subtitle="ELlearn Pro đã được tạm khóa để mở học miễn phí 100%. Nếu ứng dụng giúp ích cho hành trình IELTS của bạn, bạn có thể mời tác giả một ly cà phê."
          sealText="CARE"
        />

        <Card className="border-2 border-[#1f4e3d]/40 bg-[#1f4e3d]/8">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
            <div className="flex items-start gap-2.5 text-sm text-[#1f4e3d]">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <strong>Toàn bộ lộ trình IELTS Foundation → Band 8.0+ đang mở miễn phí!</strong>
                <p className="mt-0.5 text-xs">
                  Chức năng nâng cấp ELlearn Pro hiện được tạm khóa. Mọi đóng góp của bạn là tự
                  nguyện để duy trì server, database và hạn mức Coach Oliver AI.
                </p>
              </div>
            </div>
            <Link href="/courses">
              <Button variant="emerald" size="sm">
                Tiếp tục học miễn phí
              </Button>
            </Link>
          </CardContent>
        </Card>

        {isError && (
          <Card className="border-[#a67c2e]/50 bg-[#a67c2e]/10">
            <CardContent className="pt-4 text-xs text-[#6f5117]">
              Không kết nối được máy chủ cấu hình Donate lúc này — đang hiển thị thông tin VietQR
              mặc định.
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Coffee className="h-5 w-5 text-[#8b2635]" />
                  Chọn mức ủng hộ tùy tâm
                </CardTitle>
                <Badge variant="burgundy">100% Tự nguyện</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                {presets.map((preset) => {
                  const active =
                    !customAmount.trim() && selectedAmount === preset.amountVnd;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setCustomAmount("");
                        setSelectedAmount(preset.amountVnd);
                      }}
                      className={`rounded-xl border-2 p-3.5 text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#8b2635] bg-[#8b2635]/8 shadow-sm"
                          : "border-[#d8cbb1] bg-[#fffdf8] hover:border-[#a67c2e]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#10223d]">
                          {preset.label}
                        </span>
                        <span className="font-editorial text-base font-bold text-[#8b2635]">
                          {formatVnd(preset.amountVnd)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5b5346]">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#10223d]">
                    Hoặc nhập số tiền khác (VND, tối thiểu 10.000đ)
                  </label>
                  <Input
                    type="number"
                    min={10000}
                    step={5000}
                    placeholder="VD: 30000"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className={isCustomAmountInvalid ? "border-[#8b2635] focus:border-[#8b2635]" : undefined}
                  />
                  {isCustomAmountInvalid && (
                    <p className="text-[11px] font-semibold text-[#8b2635]">
                      Số tiền tối thiểu là 10.000đ. Vui lòng nhập từ 10.000đ trở lên.
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#10223d]">
                    Lời nhắn gửi tác giả (tùy chọn)
                  </label>
                  <Input
                    maxLength={50}
                    placeholder="VD: Chuc ELlearn phat trien"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#d8cbb1] bg-[#f7f4ec] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5b5346]">Ngân hàng</span>
                  <span className="font-bold text-[#10223d]">{bankCode}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5b5346]">Chủ tài khoản</span>
                  <span className="font-bold text-[#10223d]">{accountName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5b5346]">Số tài khoản</span>
                  <button
                    type="button"
                    onClick={() => void copyText(accountNo, "account")}
                    className="inline-flex items-center gap-1.5 font-mono font-bold text-[#1b365d] hover:underline cursor-pointer"
                  >
                    {accountNo}
                    {copiedKey === "account" ? (
                      <Check className="h-3.5 w-3.5 text-[#1f4e3d]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5b5346]">Nội dung CK</span>
                  <button
                    type="button"
                    onClick={() => void copyText(transferNote, "note")}
                    className="inline-flex items-center gap-1.5 font-medium text-[#1b365d] hover:underline cursor-pointer text-right"
                  >
                    <span>{transferNote}</span>
                    {copiedKey === "note" ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#1f4e3d]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" />
                    )}
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-b-[#a67c2e]">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-[#1b365d]" />
                  Quét mã VietQR 24/7
                </CardTitle>
                <Badge variant="gold">NAPAS 247</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-4 text-center">
              {isCustomAmountInvalid ? (
                <div className="flex h-64 w-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#8b2635]/50 bg-[#8b2635]/5 p-5 text-center">
                  <QrCode className="h-10 w-10 text-[#8b2635]/60" />
                  <p className="mt-3 text-xs font-bold text-[#8b2635]">
                    Số tiền chưa hợp lệ (dưới 10.000đ)
                  </p>
                  <p className="mt-1 text-[11px] text-[#5b5346]">
                    Vui lòng nhập từ 10.000đ trở lên hoặc chọn lại mốc gợi ý để tạo mã VietQR.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl border-2 border-[#d8cbb1] bg-white p-3 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrSrc}
                      alt={`VietQR ủng hộ ${formatVnd(effectiveAmount)}`}
                      className="h-64 w-64 rounded-lg object-contain"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="font-editorial text-2xl font-bold text-[#8b2635]">
                      {formatVnd(effectiveAmount)}
                    </p>
                    <p className="text-[11px] text-[#5b5346]">
                      Quét bằng app ngân hàng để tự điền sẵn số tài khoản, số tiền &amp; nội dung CK
                    </p>
                    <p className="text-xs text-[#5b5346] flex items-center justify-center gap-1.5 pt-1">
                      <Heart className="h-3.5 w-3.5 text-[#8b2635]" />
                      Cảm ơn bạn đã tiếp sức cho dự án ELlearn IELTS!
                    </p>
                  </div>

                  {localQrDataUrl && (
                    <a
                      href={localQrDataUrl}
                      download={`vietqr-ellearn-${effectiveAmount}.png`}
                      className="w-full"
                    >
                      <Button variant="outline" size="sm" className="w-full">
                        <Download className="mr-1.5 h-4 w-4" />
                        Tải mã QR về máy
                      </Button>
                    </a>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
