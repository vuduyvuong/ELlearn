"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  Image as ImageIcon,
  Languages,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { apiPost } from "@/lib/api-client";
import { EditorialSectionHeader } from "@/components/english/OxfordMotifs";
import { SpeakButton } from "@/components/english/SpeakButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ImageTranslationResult {
  detectedLanguage: string;
  extractedText: string;
  translatedText: string;
  keyVocabulary: {
    word: string;
    phoneticUk: string;
    partOfSpeech: string;
    meaningVi: string;
  }[];
  grammarNotesVi: string;
  targetLang: "vi" | "en";
}

function compressImageToJpegDataUrl(
  source: HTMLImageElement | HTMLVideoElement,
  srcWidth: number,
  srcHeight: number,
  maxEdge = 1400,
): string {
  const scale = Math.min(1, maxEdge / Math.max(srcWidth, srcHeight, 1));
  const w = Math.max(1, Math.round(srcWidth * scale));
  const h = Math.max(1, Math.round(srcHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function loadFileAsCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Định dạng ảnh không được hỗ trợ."));
      img.onload = () => {
        const compressed = compressImageToJpegDataUrl(
          img,
          img.naturalWidth || img.width,
          img.naturalHeight || img.height,
        );
        resolve(compressed);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function TranslateImagePage() {
  const { data: session } = useSession();
  const [targetLang, setTargetLang] = useState<"vi" | "en">("vi");
  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<"source" | "translated" | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user" = facingMode) => {
      setCameraError(null);
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          "Trình duyệt này không hỗ trợ mở camera trực tiếp. Hãy dùng nút 'Chọn ảnh / Chụp từ máy' bên cạnh nhé.",
        );
        return;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setCameraOpen(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play().catch(() => undefined);
          }
        });
      } catch {
        setCameraError(
          "Không mở được camera (có thể bạn chưa cấp quyền camera cho trình duyệt). Bạn có thể cấp quyền hoặc bấm 'Chọn ảnh / Chụp từ máy'.",
        );
      }
    },
    [facingMode],
  );

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const translateMutation = useMutation({
    mutationFn: (payload: { imageBase64: string; targetLang: "vi" | "en" }) =>
      apiPost<ImageTranslationResult>(
        "/ai/translate-image",
        {
          imageBase64: payload.imageBase64,
          mimeType: "image/jpeg",
          targetLang: payload.targetLang,
        },
        session?.accessToken,
      ),
  });

  const handleFileSelected = useCallback(
    async (file: File | null | undefined) => {
      if (!file || !file.type.startsWith("image/")) return;
      stopCamera();
      setCameraError(null);
      try {
        const compressed = await loadFileAsCompressedDataUrl(file);
        setImageDataUrl(compressed);
        translateMutation.reset();
      } catch (err) {
        setCameraError(
          err instanceof Error ? err.message : "Không thể xử lý hình ảnh này.",
        );
      }
    },
    [stopCamera, translateMutation],
  );

  // Support Ctrl+V pasting screenshots directly
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void handleFileSelected(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFileSelected]);

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const dataUrl = compressImageToJpegDataUrl(
      video,
      video.videoWidth,
      video.videoHeight,
    );
    if (!dataUrl) return;
    setImageDataUrl(dataUrl);
    translateMutation.reset();
    stopCamera();
  };

  const handleFlipCamera = () => {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextMode);
    if (cameraOpen) {
      void startCamera(nextMode);
    }
  };

  const copyText = async (text: string, key: "source" | "translated") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const result = translateMutation.data?.data;

  return (
    <div className="space-y-6">
      <EditorialSectionHeader
        eyebrow="Camera OCR · Gemini Multimodal Vision"
        title="Chụp hình & Dịch bằng hình ảnh"
        subtitle="Chụp trực tiếp sách, bài đọc IELTS, bảng hiệu hoặc dán ảnh chụp màn hình (Ctrl+V) để nhận diện chữ, dịch song ngữ và trích xuất từ vựng cần học."
        sealText="SCAN"
      />

      {/* Direction Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#556070]">Chiều dịch:</span>
          <button
            type="button"
            onClick={() => setTargetLang("vi")}
            className={cn(
              "rounded-xl border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer",
              targetLang === "vi"
                ? "border-[#1b365d] bg-[#1b365d] text-white"
                : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
            )}
          >
            Tiếng Anh (EN) → Tiếng Việt (VI)
          </button>
          <button
            type="button"
            onClick={() => setTargetLang("en")}
            className={cn(
              "rounded-xl border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer",
              targetLang === "en"
                ? "border-[#1f4e3d] bg-[#1f4e3d] text-white"
                : "border-[#d5c7ad] bg-[#fffdf8] text-[#556070]",
            )}
          >
            Tiếng Việt (VI) → Tiếng Anh IELTS (EN)
          </button>
        </div>

        <Badge variant="outline">Hỗ trợ dán ảnh nhanh bằng Ctrl + V</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Left: Capture / Upload / Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Camera className="h-5 w-5 text-[#1b365d]" />
              Ảnh cần dịch
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Hidden file inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            />
            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            />

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              {!cameraOpen ? (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => void startCamera(facingMode)}
                >
                  <Camera className="mr-1.5 h-4 w-4" />
                  Mở Camera trực tiếp
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="emerald"
                    size="sm"
                    onClick={captureFromCamera}
                  >
                    <Camera className="mr-1.5 h-4 w-4" />
                    Chụp ngay
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleFlipCamera}
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    Đổi camera
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={stopCamera}
                  >
                    <X className="mr-1.5 h-3.5 w-3.5" />
                    Đóng
                  </Button>
                </>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-1.5 h-4 w-4" />
                Tải ảnh lên
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="sm:hidden"
                onClick={() => nativeCameraInputRef.current?.click()}
              >
                <ImageIcon className="mr-1.5 h-4 w-4" />
                Camera máy
              </Button>
            </div>

            {cameraError && (
              <p className="rounded-xl border border-[#8b2635]/30 bg-[#8b2635]/10 px-3 py-2 text-xs text-[#8b2635]">
                {cameraError}
              </p>
            )}

            {/* Live Camera View */}
            {cameraOpen && (
              <div className="relative overflow-hidden rounded-2xl border-2 border-[#1b365d] bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[360px] w-full object-contain"
                />
              </div>
            )}

            {/* Preview or Dropzone */}
            {!cameraOpen && imageDataUrl ? (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-2xl border-2 border-[#d8cbb1] bg-[#f7f4ec] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageDataUrl}
                    alt="Ảnh chuẩn bị dịch"
                    className="mx-auto max-h-[340px] w-auto rounded-xl object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageDataUrl("");
                      translateMutation.reset();
                    }}
                    className="absolute top-3 right-3 rounded-lg bg-[#10223d]/80 p-1.5 text-white hover:bg-[#8b2635] cursor-pointer"
                    title="Xóa ảnh"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <Button
                  size="lg"
                  variant="emerald"
                  className="w-full"
                  disabled={translateMutation.isPending}
                  onClick={() =>
                    translateMutation.mutate({
                      imageBase64: imageDataUrl,
                      targetLang,
                    })
                  }
                >
                  {translateMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang đọc chữ &amp; dịch bằng AI...
                    </>
                  ) : (
                    <>
                      <Languages className="mr-2 h-4 w-4" />
                      Nhận diện chữ &amp; Dịch ngay
                    </>
                  )}
                </Button>
              </div>
            ) : !cameraOpen ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#c9b896] bg-[#faf7f0] p-6 text-center transition hover:border-[#1b365d]"
              >
                <ImageIcon className="h-10 w-10 text-[#8b2635]/70" />
                <p className="mt-3 text-sm font-bold text-[#10223d]">
                  Kéo thả ảnh vào đây, bấm chọn ảnh hoặc nhấn Ctrl + V
                </p>
                <p className="mt-1 text-xs text-[#556070]">
                  Hỗ trợ ảnh chụp trang sách, đề thi IELTS, bài báo, bảng hiệu (JPG, PNG, WebP)
                </p>
              </div>
            ) : null}

            {translateMutation.isError && (
              <p className="rounded-xl border border-[#8b2635]/40 bg-[#8b2635]/10 p-3 text-xs text-[#8b2635]">
                {translateMutation.error instanceof Error
                  ? translateMutation.error.message
                  : "Không thể dịch hình ảnh lúc này. Vui lòng thử lại sau vài giây."}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Right: Translation Result */}
        <div className="space-y-4">
          {!result && !translateMutation.isPending && (
            <Card className="h-full">
              <CardContent className="flex h-full min-h-[280px] flex-col items-center justify-center p-8 text-center">
                <Sparkles className="h-9 w-9 text-[#a67c2e]" />
                <h3 className="font-editorial mt-3 text-lg font-bold text-[#10223d]">
                  Kết quả nhận diện &amp; dịch thuật sẽ hiện tại đây
                </h3>
                <p className="mt-1 max-w-sm text-xs text-[#556070]">
                  Hệ thống tự động tách toàn bộ văn bản trong ảnh, dịch sang ngôn ngữ bạn chọn và
                  trích xuất sẵn các từ vựng đáng học để bạn bấm tra từ điển chi tiết.
                </p>
              </CardContent>
            </Card>
          )}

          {translateMutation.isPending && (
            <Card>
              <CardContent className="space-y-3 py-12 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1b365d]" />
                <p className="font-editorial text-lg font-bold text-[#10223d]">
                  Coach Oliver Vision đang đọc ảnh...
                </p>
                <p className="text-xs text-[#556070]">
                  Quá trình nhận diện chữ (OCR), dịch nghĩa và lọc từ vựng IELTS mất khoảng 2–5 giây.
                </p>
              </CardContent>
            </Card>
          )}

          {result && (
            <>
              {/* Translated Text */}
              <Card className="border-b-[#1f4e3d]">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base text-[#1f4e3d]">
                      Bản dịch ({result.targetLang === "vi" ? "Tiếng Việt" : "Tiếng Anh IELTS"})
                    </CardTitle>
                    <div className="flex items-center gap-1.5">
                      {result.targetLang === "en" && result.translatedText && (
                        <SpeakButton text={result.translatedText.slice(0, 300)} size="xs" label="Nghe" />
                      )}
                      {result.translatedText && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void copyText(result.translatedText, "translated")}
                        >
                          {copiedKey === "translated" ? (
                            <Check className="mr-1 h-3.5 w-3.5 text-[#1f4e3d]" />
                          ) : (
                            <Copy className="mr-1 h-3.5 w-3.5" />
                          )}
                          Copy
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line rounded-xl bg-[#1f4e3d]/8 p-4 text-sm leading-relaxed text-[#10223d]">
                    {result.translatedText || "Không phát hiện nội dung văn bản để dịch."}
                  </p>
                </CardContent>
              </Card>

              {/* Extracted Source Text */}
              {result.extractedText && (
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-base">Văn bản gốc nhận diện từ ảnh (OCR)</CardTitle>
                      <div className="flex items-center gap-1.5">
                        {result.detectedLanguage !== "vi" && (
                          <SpeakButton text={result.extractedText.slice(0, 300)} size="xs" label="Nghe gốc" />
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void copyText(result.extractedText, "source")}
                        >
                          {copiedKey === "source" ? (
                            <Check className="mr-1 h-3.5 w-3.5 text-[#1f4e3d]" />
                          ) : (
                            <Copy className="mr-1 h-3.5 w-3.5" />
                          )}
                          Copy
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-line rounded-xl border border-[#e4dac5] bg-[#faf7f0] p-3.5 text-xs leading-relaxed text-[#162032]">
                      {result.extractedText}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Grammar Notes */}
              {result.grammarNotesVi && (
                <Card className="border-[#a67c2e]/40 bg-[#a67c2e]/10">
                  <CardContent className="pt-4 text-xs text-[#4b3810]">
                    <strong className="text-[#8b2635]">Ghi chú ngữ pháp &amp; ngữ cảnh:</strong>{" "}
                    {result.grammarNotesVi}
                  </CardContent>
                </Card>
              )}

              {/* Key Vocabulary Extracted */}
              {result.keyVocabulary.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">
                      Từ vựng nổi bật trong ảnh ({result.keyVocabulary.length})
                    </CardTitle>
                    <p className="text-xs text-[#556070]">
                      Bấm vào bất kỳ từ nào để mở Từ điển chi tiết (loại từ, cách dùng &amp; từ đồng nghĩa).
                    </p>
                  </CardHeader>
                  <CardContent className="grid gap-2.5 sm:grid-cols-2">
                    {result.keyVocabulary.map((v) => (
                      <div
                        key={v.word}
                        className="flex items-start justify-between gap-2 rounded-xl border border-[#e4dac5] bg-[#fffdf8] p-3 text-xs transition hover:border-[#1b365d]"
                      >
                        <Link
                          href={`/dictionary?word=${encodeURIComponent(v.word)}`}
                          className="flex-1"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <strong className="text-sm text-[#10223d] hover:underline">
                              {v.word}
                            </strong>
                            {v.partOfSpeech && <Badge variant="teal">{v.partOfSpeech}</Badge>}
                          </div>
                          {v.phoneticUk && (
                            <p className="font-ipa mt-0.5 text-[11px] text-[#8b2635]">
                              {v.phoneticUk}
                            </p>
                          )}
                          <p className="mt-1 font-medium text-[#1f4e3d]">{v.meaningVi}</p>
                          <span className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-bold text-[#1b365d]">
                            Tra chi tiết <ArrowRight className="h-3 w-3" />
                          </span>
                        </Link>
                        <SpeakButton text={v.word} size="xs" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
