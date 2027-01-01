"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/site/logo";
import { roleLabel, type Role } from "@/lib/auth/roles";
import { cn } from "@/lib/cn";

type NavLink = { href: string; label: string; isForSuperAdmin?: boolean };

const GROUPS: { title?: string; links: NavLink[] }[] = [
  {
    links: [
      { href: "/studio", label: "Dashboard" },
      { href: "/studio/articles", label: "Articles" },
      { href: "/studio/podcasts", label: "Podcasts" },
      { href: "/studio/comments", label: "Comments" },
      { href: "/studio/categories", label: "Categories", isForSuperAdmin: true },
      { href: "/studio/tags", label: "Tags" },
    ],
  },
  {
    title: "Manage",
    links: [
      { href: "/studio/users", label: "Users", isForSuperAdmin: true },
      { href: "/studio/activity", label: "Activity", isForSuperAdmin: true },
      { href: "/studio/status", label: "Site status", isForSuperAdmin: true },
    ],
  },
];

/** A column beside the page on a computer, a bar with a menu above it on a phone. */
export function StudioNav({ name, role }: { name: string; role: Role }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="border-b border-line lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between px-5 py-4 lg:px-6 lg:pb-7 lg:pt-7">
        <Link href="/" className="text-ink" title="Go to the site">
          <Logo className="w-40 lg:w-44" />
        </Link>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="studio-menu"
          onClick={() => setIsOpen(!isOpen)}
          className="cursor-pointer rounded-full border border-black/15 px-4 py-1.5 text-sm font-semibold text-ink lg:hidden"
        >
          {isOpen ? "Close" : "Menu"}
        </button>
      </div>

      <nav
        id="studio-menu"
        aria-label="Studio"
        // On a phone, choosing a page closes the menu.
        onClick={() => setIsOpen(false)}
        className={cn("px-3 pb-5 text-[15px] lg:block", !isOpen && "hidden")}
      >
        {GROUPS.map(({ title, links }) => {
          const allowed = links.filter((link) => !link.isForSuperAdmin || role === "super_admin");
          return (
            allowed.length > 0 && (
              <div key={title ?? ""} className="mb-5">
                {title && <p className="mb-1 px-3 text-[13px] text-muted">{title}</p>}
                {allowed.map(({ href, label }) => {
                  const isCurrent = href === "/studio" ? pathname === href : pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "block rounded-lg px-3 py-2",
                        isCurrent
                          ? "bg-black/[0.06] font-semibold text-ink"
                          : "text-ink/75 hover:bg-black/[0.04] hover:text-ink"
                      )}
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
            )
          );
        })}
        <Link
          href="/account"
          className="block rounded-lg px-3 py-2 text-[13.5px] leading-snug text-muted hover:bg-black/[0.04] hover:text-ink"
        >
          <span className="block font-medium text-ink">{name}</span>
          {roleLabel(role)}, your account
        </Link>
      </nav>
    </header>
  );
}
