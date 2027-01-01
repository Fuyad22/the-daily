import "server-only";
import { Resend } from "resend";
import { logActivity } from "@/lib/activity";
import { canPublish, roleLabel, type Role } from "@/lib/auth/roles";
import { formatDateTime } from "@/lib/format";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const FROM = process.env.EMAIL_FROM || `${SITE_NAME} <onboarding@resend.dev>`;

type Recipient = { name: string; email: string; emailVerified: boolean };

type Message = {
  subject: string;
  heading: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  /** Why this arrived, or what to do if it shouldn't have. */
  footnote: string;
};

/**
 * Who emails can reach. Resend's shared resend.dev address only delivers to the
 * inbox of whoever owns the Resend account, until a domain is verified there.
 */
export function emailReach(): "nobody" | "owner" | "everyone" {
  if (!process.env.RESEND_API_KEY) return "nobody";
  return /@resend\.dev>?\s*$/i.test(FROM) ? "owner" : "everyone";
}

/**
 * Sends one email. Resend reports problems in its answer and never throws, so a
 * failure is written to the activity log, where the Studio shows it.
 */
async function sendEmail(to: Recipient, message: Message): Promise<{ error: string | null }> {
  let error: string | null = null;

  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: FROM,
      to: to.email,
      // A subject is one line, and a headline can hold whatever someone pasted.
      subject: message.subject.replace(/\s+/g, " "),
      html: toHtml(message),
      text: toText(message),
    });
    error = result.error?.message ?? null;
  } else if (SITE_URL.startsWith("http://localhost")) {
    // The links in these messages open accounts, so they are never printed to
    // the logs of the real site.
    console.log(`[email] to ${to.email}: ${message.subject}\n${toText(message)}\n`);
  } else {
    error = "Email isn't set up: RESEND_API_KEY is missing.";
  }

  if (error) {
    console.error(`An email was not sent ("${message.subject}"): ${error}`);
    await logActivity({
      action: "email.failed",
      actor: null,
      target: { id: to.email, name: to.email },
      detail: { subject: message.subject, reason: error },
    });
  }
  return { error };
}

/**
 * No name until the address is confirmed. A stranger may have typed both, with a
 * message for whoever owns the address in place of a name.
 */
function greeting({ name, emailVerified }: Recipient): string {
  return emailVerified ? `Hello ${name},` : "Hello,";
}

export function sendVerificationEmail(to: Recipient, url: string) {
  return sendEmail(to, {
    subject: "Confirm your email address",
    heading: "Confirm your email address",
    paragraphs: [
      greeting(to),
      `Open the link below to finish creating your ${SITE_NAME} account. It works for 24 hours.`,
    ],
    button: { label: "Confirm email", url },
    footnote: "If you didn’t create an account, you can ignore this email.",
  });
}

export function sendPasswordResetEmail(to: Recipient, url: string) {
  return sendEmail(to, {
    subject: "Choose a new password",
    heading: "Choose a new password",
    paragraphs: [
      greeting(to),
      `Open the link below to choose a new password for your ${SITE_NAME} account. It works once, for one hour.`,
    ],
    button: { label: "Choose a new password", url },
    footnote: "If you didn’t ask for this, you can ignore this email. Your password stays the same.",
  });
}

/** Someone signed up with an address that already has an account. */
export function sendAccountExistsEmail(to: Recipient) {
  return sendEmail(to, {
    subject: "You already have an account",
    heading: "You already have an account",
    paragraphs: [
      greeting(to),
      `Someone tried to create a ${SITE_NAME} account with this address, but there is one already. If that was you, sign in with your password, or choose a new one.`,
    ],
    button: { label: "Choose a new password", url: `${SITE_URL}/forgot-password` },
    footnote: "If it wasn’t you, you can ignore this email. Nothing has changed.",
  });
}

const SECURITY_NOTICES = {
  passwordChanged: {
    heading: "Your password was changed",
    text: "The password of your account was changed",
  },
  twoStepOn: {
    heading: "Two-step sign-in is on",
    text: "Two-step sign-in was turned on for your account",
  },
  twoStepOff: {
    heading: "Two-step sign-in is off",
    text: "Two-step sign-in was turned off for your account",
  },
  twoStepReset: {
    heading: "Two-step sign-in was reset",
    text: "A Super Admin reset two-step sign-in for your account, so you can set it up again",
  },
  backupCodeUsed: {
    heading: "A backup code was used",
    text: "Someone signed in to your account with one of your backup codes",
  },
} as const;

/** Tells people about changes to their account, in case they didn't make them. */
export function sendSecurityNotice(to: Recipient, notice: keyof typeof SECURITY_NOTICES) {
  const { heading, text } = SECURITY_NOTICES[notice];
  return sendEmail(to, {
    subject: heading,
    heading,
    paragraphs: [
      greeting(to),
      `${text} on ${formatDateTime(new Date())}, Dhaka time. If you did this, there is nothing more to do.`,
      "If you didn’t, choose a new password now. That also signs out every device.",
    ],
    button: { label: "Choose a new password", url: `${SITE_URL}/forgot-password` },
    footnote: `You get this email because you have a ${SITE_NAME} account.`,
  });
}

export function sendWelcomeToStaffEmail(to: Recipient, role: Role) {
  const heading = `Your role is now ${roleLabel(role)}`;
  return sendEmail(to, {
    subject: heading,
    heading,
    paragraphs: [
      greeting(to),
      `You can now work in Studio, where ${SITE_NAME} is written and published. The first time you open it, you will set up two-step sign-in with an app on your phone.`,
      ...(canPublish(role)
        ? []
        : ["What you write is published once a Super Admin approves it. Studio shows you when that happens, or what to change."]),
    ],
    button: { label: "Open Studio", url: `${SITE_URL}/studio` },
    footnote: `You get this email because a Super Admin changed your role at ${SITE_NAME}.`,
  });
}

/** `path` is where the post is in Studio. */
type PostInEmail = { kind: string; title: string; path: string };

/** To a Super Admin, when a Sub Admin sends something. */
export function sendApprovalRequestEmail(
  to: Recipient,
  writer: string,
  { kind, title, path }: PostInEmail
) {
  return sendEmail(to, {
    subject: `Waiting for your approval: ${title}`,
    heading: "Waiting for your approval",
    paragraphs: [
      greeting(to),
      `${writer} sent you the ${kind} “${title}”. It is published only if you approve it.`,
    ],
    button: { label: "Read it in Studio", url: `${SITE_URL}${path}` },
    footnote: `You get this email because you are a Super Admin at ${SITE_NAME}.`,
  });
}

/** To whoever wrote it, when a Super Admin decided. With a note, it was sent back. */
export function sendDecisionEmail(
  to: Recipient,
  { kind, title, path, note }: PostInEmail & { note?: string }
) {
  return sendEmail(to, {
    subject: `${note ? "Sent back" : "Approved"}: ${title}`,
    heading: note ? `Your ${kind} needs a change` : `Your ${kind} was approved`,
    paragraphs: [
      greeting(to),
      ...(note
        ? [`“${title}” is back in your drafts. This is what should change:`, note]
        : [`“${title}” was approved and published.`]),
    ],
    button: { label: "Open it in Studio", url: `${SITE_URL}${path}` },
    footnote: `You get this email because you wrote this ${kind} for ${SITE_NAME}.`,
  });
}

export function sendTestEmail(to: Recipient) {
  return sendEmail(to, {
    subject: "Test email",
    heading: "Emails are working",
    paragraphs: [greeting(to), `This is the test email you sent from Studio at ${SITE_NAME}.`],
    footnote: "You sent this from the Site status page.",
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toText({ heading, paragraphs, button, footnote }: Message): string {
  return [
    SITE_NAME,
    heading,
    ...paragraphs,
    ...(button ? [`${button.label}:\n${button.url}`] : []),
    footnote,
  ].join("\n\n");
}

// Email programs drop stylesheets and modern layout, hence the table and the
// style on every element.
function toHtml({ heading, paragraphs, button, footnote }: Message): string {
  const serif = "Georgia, 'Times New Roman', serif";
  const sans = "'Helvetica Neue', Helvetica, Arial, sans-serif";
  const url = button && escapeHtml(button.url);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;background:#ffffff;color:#121212;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td align="center" style="padding:32px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
<tr><td align="center" style="padding-bottom:16px;border-bottom:4px double #121212;font:700 28px/1.2 ${serif};">${escapeHtml(SITE_NAME)}</td></tr>
<tr><td style="padding-top:32px;">
<h1 style="margin:0 0 20px;font:700 24px/1.3 ${serif};">${escapeHtml(heading)}</h1>
${paragraphs.map((text) => `<p style="margin:0 0 16px;font:400 16px/1.6 ${sans};white-space:pre-line;">${escapeHtml(text)}</p>`).join("\n")}
${
  button
    ? `<p style="margin:28px 0;"><a href="${url}" style="display:inline-block;padding:13px 26px;border-radius:999px;background:#121212;color:#ffffff;font:600 15px/1.2 ${sans};text-decoration:none;">${escapeHtml(button.label)}</a></p>
<p style="margin:0 0 16px;font:400 13px/1.6 ${sans};color:#666666;">If the button doesn’t work, copy this address into your browser:<br><a href="${url}" style="color:#326891;word-break:break-all;">${url}</a></p>`
    : ""
}
</td></tr>
<tr><td style="padding-top:16px;border-top:1px solid #e2e2e2;font:400 13px/1.6 ${sans};color:#666666;">${escapeHtml(footnote)}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
