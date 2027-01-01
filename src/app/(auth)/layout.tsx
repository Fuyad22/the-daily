import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/site/logo";

export const metadata: Metadata = {
  robots: { index: false },
  // Links from emails carry a one-time key in their address. This keeps it from
  // being passed on to the next site.
  referrer: "no-referrer",
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen justify-center px-6 pb-16 pt-8 sm:pt-16">
      <div className="w-full max-w-[24rem]">
        <header className="border-b-4 border-double border-ink pb-5">
          <Link href="/" className="block text-ink">
            <Logo className="mx-auto w-[250px]" />
          </Link>
        </header>
        <main className="pt-8">{children}</main>
      </div>
    </div>
  );
}
