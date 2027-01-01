import "server-only";
import { isBlobConfigured } from "@/lib/blob";
import { emailReach } from "@/lib/email";
import { SITE_URL } from "@/lib/site";
import { isStripeConfigured } from "@/lib/stripe";
import { isTranslationConfigured } from "@/lib/translate";

export type StatusItem = {
  name: string;
  /** "off" is for things the site can do without. */
  state: "ready" | "limited" | "off";
  text: string;
};

const EMAIL: Record<ReturnType<typeof emailReach>, Omit<StatusItem, "name">> = {
  everyone: { state: "ready", text: "Confirmation and password emails reach everyone." },
  owner: {
    state: "limited",
    text: "Emails only reach the owner of the Resend account, so nobody else can confirm an address or reset a password. Verify the site’s domain at Resend, then change EMAIL_FROM to an address on it.",
  },
  nobody: {
    state: "limited",
    text: "No email is sent, so new readers can’t confirm their address. Set RESEND_API_KEY.",
  },
};

export function siteStatus(): StatusItem[] {
  return [
    { name: "Email", ...EMAIL[emailReach()] },
    isBlobConfigured()
      ? { name: "Photo uploads", state: "ready", text: "Writers can upload photos." }
      : {
          name: "Photo uploads",
          state: "off",
          text: "Writers paste the address of a photo instead. For uploads, connect a public Blob store in Vercel.",
        },
    isTranslationConfigured()
      ? { name: "Bangla translation", state: "ready", text: "Readers can switch an article to Bangla." }
      : {
          name: "Bangla translation",
          state: "off",
          text: "The button is hidden. Set GOOGLE_TRANSLATE_API_KEY to show it.",
        },
    isStripeConfigured()
      ? { name: "Subscriptions", state: "ready", text: "Readers can subscribe." }
      : {
          name: "Subscriptions",
          state: "off",
          text: "The subscribe page says “coming soon”. Premium articles stay closed to readers.",
        },
    SITE_URL.startsWith("https://")
      ? { name: "Address", state: "ready", text: SITE_URL }
      : { name: "Address", state: "limited", text: `${SITE_URL} is only for testing.` },
  ];
}
