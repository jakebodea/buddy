import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-2xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(81,180,255,0.7)] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[linear-gradient(135deg,#0f8bff,#16c6a5)] text-white shadow-[0_14px_30px_rgba(15,139,255,0.28)] hover:opacity-95",
        secondary:
          "bg-[rgba(15,23,42,0.08)] text-slate-800 hover:bg-[rgba(15,23,42,0.12)]",
        ghost:
          "bg-transparent text-slate-700 hover:bg-[rgba(15,23,42,0.08)]",
        outline:
          "border border-[rgba(15,23,42,0.12)] bg-white/80 text-slate-800 hover:bg-white",
        danger:
          "bg-[#d9485f] text-white hover:bg-[#c13d53]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-xl px-3 text-xs",
        lg: "h-11 px-5 text-sm",
        icon: "h-10 w-10",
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
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);

Button.displayName = "Button";
