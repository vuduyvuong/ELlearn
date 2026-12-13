import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?:
    | "default"
    | "navy"
    | "green"
    | "burgundy"
    | "gold"
    | "hero-gold"
    | "teal"
    | "outline";
}) {
  const styles = {
    default: "bg-[#efe7d6] text-[#162032] border-[#d5c7ad]",
    navy: "bg-[#1b365d]/12 text-[#1b365d] border-[#1b365d]/30",
    green: "bg-[#1f4e3d]/12 text-[#1f4e3d] border-[#1f4e3d]/30",
    burgundy: "bg-[#8b2635]/12 text-[#8b2635] border-[#8b2635]/30",
    gold: "bg-[#a67c2e]/15 text-[#7a5819] border-[#a67c2e]/35",
    "hero-gold": "bg-[#f7e2b5] text-[#10223d] border-[#d5b874] font-bold",
    teal: "bg-[#1f5666]/12 text-[#1f5666] border-[#1f5666]/30",
    outline: "bg-transparent text-[#556070] border-[#d5c7ad]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
