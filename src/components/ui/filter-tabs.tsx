import Link from "next/link";
import { cn } from "@/lib/cn";

/** Links that narrow a list down, with the current one marked. */
export function FilterTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { href: string; label: string; isCurrent: boolean }[];
}) {
  return (
    <nav aria-label={label} className="-mx-1 flex gap-1 overflow-x-auto px-1 text-sm">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.isCurrent ? "page" : undefined}
          className={cn(
            "whitespace-nowrap rounded-full px-3.5 py-1.5",
            tab.isCurrent ? "bg-ink font-semibold text-paper" : "text-muted hover:bg-black/[0.05] hover:text-ink"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
