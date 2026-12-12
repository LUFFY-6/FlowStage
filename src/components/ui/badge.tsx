import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-medium tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-[#28282a] text-[#d4ced3] border border-white/25 light:bg-zinc-900/[0.06] light:text-zinc-700 light:border-black/10",
        emerald:
          "bg-white/14 text-white border border-white/30 light:bg-zinc-900 text-white",
        sky:
          "bg-[#e8d5ce]/15 text-[#f3e5df] border border-[#e8d5ce]/35 light:bg-stone-200/80 light:text-stone-800 light:border-stone-300",
        amber:
          "bg-[#dfc2a8]/16 text-[#f5e2d0] border border-[#dfc2a8]/35 light:bg-amber-100 light:text-amber-900",
        rose:
          "bg-[#d4969e]/18 text-[#f7d8dc] border border-[#d4969e]/38 light:bg-rose-100 light:text-rose-900",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
