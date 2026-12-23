import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "brand"
    | "accent"
    | "verified"
    | "demo"
    | "warning"
    | "danger"
    | "outline";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-[#f7f1e7] text-[#6A5864] border-[#E7E0D7]",
    brand: "bg-[#40243B] text-[#FFFAF1] border-[#40243B]",
    accent: "bg-[#DCE78A] text-[#40243B] border-[#c5d46b]",
    verified: "bg-[#eef7f5] text-[#126859] border-[#b6ded6]",
    demo: "bg-[#D9E4F2] text-[#162B2B] border-[#c0d1e6]",
    warning: "bg-[#fdf2ef] text-[#AE432E] border-[#f2c4ba]",
    danger: "bg-[#fff1f2] text-[#9f1239] border-[#fecdd3]",
    outline: "bg-white text-[#162B2B] border-[#E7E0D7]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
