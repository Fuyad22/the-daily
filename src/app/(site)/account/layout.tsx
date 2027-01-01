import type { ReactNode } from "react";
import type { Metadata } from "next";
import { AccountTabs } from "./account-tabs";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink">Account</h1>
      <AccountTabs />
      {children}
    </main>
  );
}
