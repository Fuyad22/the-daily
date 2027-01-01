import type { ReactNode } from "react";

/** One topic of a settings page: its name on the left, what you can do on the right. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-b border-line py-8 last:border-0 sm:grid-cols-[10.5rem_1fr]">
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      <div className="flex min-w-0 flex-col items-start gap-4 text-[15px] leading-relaxed text-ink">
        {children}
      </div>
    </section>
  );
}
