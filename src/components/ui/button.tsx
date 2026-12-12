import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-br from-[#f4f4f1] to-[#c9cac5] text-[#141516] font-semibold shadow-[0_6px_22px_rgba(220,220,214,0.16)] hover:-translate-y-0.5 hover:shadow-[0_8px_28px_rgba(236,236,232,0.28)]",
        emerald:
          "bg-[#121622]/85 text-[#ecece9] border border-white/[0.16] hover:bg-[#192030] hover:border-[#e6cf98]/35",
        "emerald-solid":
          "bg-gradient-to-br from-[#f4f4f1] to-[#c9cac5] text-[#141516] font-semibold shadow-[0_6px_22px_rgba(220,220,214,0.18)] hover:scale-[1.01]",
        sky:
          "bg-[#121622]/85 text-[#d8dad6] border border-white/[0.14] hover:bg-[#192030] hover:text-white",
        amber:
          "bg-[#e6cf98]/12 text-[#f0dcb0] border border-[#e6cf98]/28 hover:bg-[#e6cf98]/20",
        rose:
          "bg-rose-400/12 text-rose-200 border border-rose-300/25 hover:bg-rose-400/20",
        outline:
          "bg-white/[0.04] text-[#d8dad6] border border-white/[0.14] backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.22)] hover:bg-white/[0.09] hover:border-[#e6cf98]/35 hover:text-white hover:-translate-y-px",
        ghost:
          "text-[#a5a6a1] hover:bg-white/[0.07] hover:text-[#ecece9]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-11 px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
