"use client";

import * as React from "react";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

export function Tilt3DCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "transition-transform duration-200 hover:-translate-y-0.5",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface IeltsCubeWord {
  word: string;
  ipa: string;
  band: string;
  pos: string;
  meaningVi: string;
  collocation: string;
  exampleEn: string;
}

export function IeltsWordCube3D({ item }: { item: IeltsCubeWord }) {
  const [face, setFace] = React.useState(0);

  const faces = [
    {
      badge: `IELTS ${item.band}`,
      title: item.word,
      sub: item.ipa,
      foot: "Chạm để xoay mặt thẻ 3D",
      bg: "from-[#1b365d] to-[#10223d]",
    },
    {
      badge: item.pos.toUpperCase(),
      title: item.meaningVi,
      sub: item.word,
      foot: "Nghĩa tiếng Việt chuẩn",
      bg: "from-[#1f4e3d] to-[#133328]",
    },
    {
      badge: "COLLOCATION",
      title: item.collocation,
      sub: "Cụm từ ăn điểm Writing/Speaking",
      foot: "Chạm xem ví dụ",
      bg: "from-[#8b2635] to-[#631723]",
    },
    {
      badge: "IN CONTEXT",
      title: item.exampleEn,
      sub: item.word,
      foot: "Quay lại mặt đầu",
      bg: "from-[#1f5666] to-[#133843]",
    },
  ];

  const current = faces[face % faces.length];

  return (
    <button
      type="button"
      onClick={() => setFace((f) => (f + 1) % faces.length)}
      className={cn(
        "group relative flex h-[156px] w-full max-w-[230px] flex-col justify-between rounded-2xl border-2 border-[#d5b874]/60 bg-gradient-to-br p-4 text-left text-[#fffdf8] shadow-[0_14px_28px_-10px_rgba(16,34,61,0.55)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer",
        current.bg,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#f7e2b5] uppercase">
          {current.badge}
        </span>
        <RotateCw className="h-3.5 w-3.5 text-[#f7e2b5] transition-transform duration-300 group-hover:rotate-90" />
      </div>
      <div className="my-1">
        <p className="font-editorial line-clamp-2 text-base font-bold leading-snug text-white">
          {current.title}
        </p>
        <p className="font-ipa mt-1 truncate text-xs text-[#e8d9b8]">
          {current.sub}
        </p>
      </div>
      <div className="flex items-center justify-between text-[10px] text-white/70">
        <span>{current.foot}</span>
        <span>
          {(face % faces.length) + 1}/{faces.length}
        </span>
      </div>
    </button>
  );
}
