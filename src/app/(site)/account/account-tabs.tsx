"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/account", label: "Profile" },
  { href: "/account/security", label: "Security" },
  { href: "/account/billing", label: "Billing" },
];

export function AccountTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="mt-6 flex gap-7 border-b border-line text-[15px]">
      {TABS.map(({ href, label }) => {
        const isCurrent = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 pb-3",
              isCurrent
                ? "border-ink font-semibold text-ink"
                : "border-transparent text-muted hover:text-ink"
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
