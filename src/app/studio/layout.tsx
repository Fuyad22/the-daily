import type { ReactNode } from "react";
import type { Metadata } from "next";
import { requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { StudioNav } from "./studio-nav";

export const metadata: Metadata = { title: "Studio", robots: { index: false } };

export default async function StudioLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(STAFF_ROLES);

  return (
    <div className="lg:flex">
      <StudioNav name={user.name} role={user.role} />
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 sm:py-9">{children}</main>
    </div>
  );
}
