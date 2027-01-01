import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/dal";
import { isStripeConfigured } from "@/lib/stripe";
import { createBillingPortalSession } from "@/lib/subscriptions/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { formatArticleDate } from "@/lib/format";
import { Section } from "@/components/ui/section";

export const metadata: Metadata = { title: "Billing" };

const ACTIVE_STATUSES = new Set(["active", "trialing"]);

export default async function BillingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/billing");

  const subscription = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.userId, user.id),
  });
  const isActive = Boolean(subscription?.status && ACTIVE_STATUSES.has(subscription.status));

  return (
    <Section title="Subscription">
      {isActive ? (
        <>
          <p>
            <strong className="font-semibold capitalize">{subscription!.status}.</strong>
            {subscription!.currentPeriodEnd && (
              <>
                {" "}
                {subscription!.cancelAtPeriodEnd ? "Ends on" : "Renews on"}{" "}
                {formatArticleDate(subscription!.currentPeriodEnd)}.
              </>
            )}
          </p>
          {isStripeConfigured() && (
            <form
              action={async () => {
                "use server";
                await createBillingPortalSession();
              }}
            >
              <SubmitButton variant="secondary" pendingLabel="Opening…">
                Manage subscription
              </SubmitButton>
            </form>
          )}
        </>
      ) : (
        <>
          <p>You don’t have a subscription.</p>
          <Link href="/subscribe" className={buttonVariants({ variant: "secondary" })}>
            See subscriptions
          </Link>
        </>
      )}
    </Section>
  );
}
