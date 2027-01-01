import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONES = {
  info: "border-line bg-black/[0.03] text-ink",
  success: "border-[#3f6b4a]/30 bg-[#e8f0ea] text-[#2f5238]",
  warning: "border-premium/30 bg-premium-bg text-[#6f4d14]",
  error: "border-danger/30 bg-danger/[0.07] text-danger",
} as const;

export function Notice({
  tone = "info",
  className,
  children,
}: {
  tone?: keyof typeof TONES;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-4 py-3 text-[14.5px] leading-relaxed",
        TONES[tone],
        className
      )}
    >
      {children}
    </div>
  );
}
