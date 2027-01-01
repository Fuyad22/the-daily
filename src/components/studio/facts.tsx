import { Fragment, type ReactNode } from "react";

/** What is filled in, for someone who can read it but not change it. */
export function Facts({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="grid max-w-3xl border-t border-line text-[15px] leading-relaxed text-ink sm:grid-cols-[9rem_1fr]">
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <Fragment key={label}>
            <dt className="pt-4 text-muted sm:border-b sm:border-line sm:pb-4">{label}</dt>
            <dd className="min-w-0 whitespace-pre-line break-words border-b border-line pb-4 pt-1 sm:pt-4">
              {value}
            </dd>
          </Fragment>
        ))}
    </dl>
  );
}
