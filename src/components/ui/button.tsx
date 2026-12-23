import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "secondary"
    | "accent"
    | "outline"
    | "ghost"
    | "danger"
    | "verified";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#40243B] text-[#FFFAF1] hover:bg-[#2F192B] border border-transparent shadow-xs",
      accent:
        "bg-[#DCE78A] text-[#40243B] hover:bg-[#cfe06a] border border-[#c5d46b] font-semibold",
      secondary:
        "bg-[#D9E4F2] text-[#162B2B] hover:bg-[#c8d8ec] border border-[#c4d3e6]",
      outline:
        "bg-white text-[#162B2B] hover:bg-[#FFFAF1] border border-[#E7E0D7]",
      ghost:
        "bg-transparent text-[#6A5864] hover:bg-[#f7f1e7] hover:text-[#40243B]",
      danger:
        "bg-[#AE432E] text-white hover:bg-[#8f3422] border border-transparent",
      verified:
        "bg-[#126859] text-white hover:bg-[#0e5246] border border-transparent",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-md",
      md: "h-10 px-4 text-sm rounded-lg",
      lg: "h-11 px-6 text-base rounded-lg",
      icon: "h-10 w-10 rounded-lg",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
