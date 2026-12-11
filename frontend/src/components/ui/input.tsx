import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] px-3.5 py-2 text-sm text-[#162032] placeholder:text-[#7c8594] focus:border-[#1b365d] focus:outline-none focus:ring-2 focus:ring-[#1b365d]/20 disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
