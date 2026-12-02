"use client";

import { cn } from "@/lib/utils";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef } from "react";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium tracking-[-0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/20 focus-visible:ring-offset-2 focus-visible:ring-offset-[#faf8f5] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-stone-900 text-stone-50 shadow-xs hover:bg-stone-800 active:scale-[0.99]",
        accent:
          "bg-[#9a6e3d] text-white shadow-xs hover:bg-[#845c31] active:scale-[0.99]",
        secondary:
          "bg-stone-100 text-stone-900 hover:bg-stone-200/80 border border-stone-200/60",
        outline:
          "border border-stone-200/90 bg-white text-stone-800 shadow-2xs hover:bg-stone-50 hover:border-stone-300",
        ghost: "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
        destructive:
          "bg-red-700 text-white shadow-xs hover:bg-red-800 active:scale-[0.99]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 px-3 text-xs",
        lg: "h-11 px-6 text-sm",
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
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
