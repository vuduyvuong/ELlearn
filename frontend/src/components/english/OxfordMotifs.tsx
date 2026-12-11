"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function WaxSealStamp({
  text = "8.0+",
  size = "md",
  className,
}: {
  text?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "h-8 w-8 text-[10px]",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
  };
  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border-2 border-[#e4b7be]/70 bg-gradient-to-br from-[#a63143] via-[#8b2635] to-[#651723] font-editorial font-bold tracking-tight text-[#fffdf8] shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),0_4px_10px_-2px_rgba(101,23,35,0.45)]",
        sizes[size],
        className,
      )}
    >
      <span className="rounded-full border border-dashed border-[#f2d2d7]/40 px-1 py-0.5 leading-none">
        {text}
      </span>
    </div>
  );
}

export function OxfordCrestIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={cn("h-9 w-9 shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="M8 8H40V25C40 34.5 32.5 41 24 44C15.5 41 8 34.5 8 25V8Z"
        fill="#1b365d"
        stroke="#d5b874"
        strokeWidth="2.5"
      />
      <path
        d="M14 15H34V24.5C34 30.8 29.3 35.4 24 37.5C18.7 35.4 14 30.8 14 24.5V15Z"
        fill="#132847"
        stroke="#d5b874"
        strokeWidth="1.2"
        strokeOpacity="0.6"
      />
      <text
        x="24"
        y="29"
        textAnchor="middle"
        fill="#fffdf8"
        fontFamily="Georgia, serif"
        fontWeight="700"
        fontSize="14"
      >
        EL
      </text>
    </svg>
  );
}

export function EditorialSectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
  sealText,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  sealText?: string;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {sealText && <WaxSealStamp text={sealText} size="md" />}
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#8b2635] uppercase">
            {eyebrow}
          </p>
          <h2 className="font-editorial mt-0.5 text-xl font-bold tracking-tight text-[#10223d] sm:text-2xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-xs leading-relaxed text-[#556070] sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function OxfordSticker({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  const icons: Record<string, { bg: string; glyph: string; border: string }> = {
    quill: { bg: "#1b365d", glyph: "✒", border: "#d5b874" },
    lexicon: { bg: "#1f4e3d", glyph: "Aa", border: "#a8d5c2" },
    crest: { bg: "#8b2635", glyph: "★", border: "#f0c9cf" },
    crown: { bg: "#a67c2e", glyph: "♛", border: "#f7e2b5" },
  };
  const cfg = icons[id] ?? icons.crest;
  return (
    <div
      className={cn(
        "flex h-12 w-12 items-center justify-center rounded-2xl border-2 font-editorial text-lg font-bold text-[#fffdf8] shadow-md",
        className,
      )}
      style={{ backgroundColor: cfg.bg, borderColor: cfg.border }}
    >
      {cfg.glyph}
    </div>
  );
}
