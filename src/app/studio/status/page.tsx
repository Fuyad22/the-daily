import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/dal";
import { emailReach } from "@/lib/email";
import { siteStatus, type StatusItem } from "@/lib/status";
import { TestEmailButton } from "./test-email-button";

export const metadata: Metadata = { title: "Site status" };

const STATES: Record<StatusItem["state"], { label: string; dot: string }> = {
  ready: { label: "Working", dot: "bg-[#3f8a55]" },
  limited: { label: "Needs you", dot: "bg-danger" },
  off: { label: "Not set up", dot: "bg-black/25" },
};

export default async function StatusPage() {
  const user = await requireRole(["super_admin"]);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Site status</h1>
        <p className="mt-1 text-[15px] text-muted">
          What works on the site right now, and what still has to be set up.
        </p>
      </div>
      <ul className="border-t border-line">
        {siteStatus().map(({ name, state, text }) => (
          <li
            key={name}
            className="grid gap-x-8 gap-y-1.5 border-b border-line py-5 sm:grid-cols-[11rem_1fr]"
          >
            <div>
              <h2 className="text-[15px] font-semibold text-ink">{name}</h2>
              <p className="mt-0.5 flex items-center gap-2 text-[13.5px] text-muted">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${STATES[state].dot}`} />
                {STATES[state].label}
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 text-[15px] leading-relaxed text-ink">
              <p className="break-words">{text}</p>
              {name === "Email" && emailReach() !== "nobody" && (
                <TestEmailButton email={user.email} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
