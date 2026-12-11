import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1b365d]/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "border border-[#10223d] border-b-[3px] bg-gradient-to-b from-[#264a7e] via-[#1b365d] to-[#132847] text-[#fffdf8] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_3px_8px_rgba(16,34,61,0.22)] hover:from-[#214170] hover:to-[#0f203a]",
        burgundy:
          "border border-[#611824] border-b-[3px] bg-gradient-to-b from-[#a73244] via-[#8b2635] to-[#6e1c28] text-[#fffdf8] shadow-[inset_0_1px_0_rgba(255,244,230,0.25),0_3px_8px_rgba(97,24,36,0.24)] hover:from-[#992b3c] hover:to-[#5e1721]",
        emerald:
          "border border-[#14372a] border-b-[3px] bg-gradient-to-b from-[#2b6b54] via-[#1f4e3d] to-[#163a2d] text-[#fffdf8] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_3px_8px_rgba(20,55,42,0.24)] hover:from-[#245c48] hover:to-[#112e23]",
        gold:
          "border border-[#7b591e] border-b-[3px] bg-gradient-to-b from-[#c79a44] via-[#a67c2e] to-[#8a6522] text-[#fffdf8] shadow-[inset_0_1px_0_rgba(255,251,236,0.35),0_3px_8px_rgba(123,89,30,0.22)]",
        secondary:
          "border border-[#c9b896] border-b-[3px] bg-gradient-to-b from-[#f5efe1] to-[#e7dcc4] text-[#162032] shadow-[inset_0_1px_0_rgba(255,253,248,0.85)] hover:from-[#efe6d2] hover:to-[#dfd1b4]",
        outline:
          "border-[1.5px] border-[#cbbba0] bg-[#fffdf8] text-[#162032] shadow-[0_2px_4px_rgba(22,32,50,0.08)] hover:border-[#1b365d]/60 hover:bg-[#f5efe1]",
        ghost: "hover:bg-[#ede4d1]/75 text-[#556070] hover:text-[#162032]",
        destructive: "bg-[#8b2635] text-white shadow-xs hover:bg-[#731e2b]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-xl px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = "Button";
