import * as React from "react";
import { SearchX } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d6d3d1] bg-white px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f5f3ef] text-[#78716c]">
        {icon || <SearchX className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-[#1c1917]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#57534e]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
