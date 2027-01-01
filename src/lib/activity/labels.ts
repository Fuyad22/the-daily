export const ACTIVITY_GROUPS = {
  people: "People",
  newsroom: "Newsroom",
  account: "Sign-ins",
  problem: "Problems",
} as const;

export type ActivityGroup = keyof typeof ACTIVITY_GROUPS;

// How the Activity page puts each entry into words, after the person's name.
// {target} is the entry's target; the other words in braces come from its detail.
export const ACTIVITY = {
  "account.signed_in": { group: "account", text: "signed in from {device}" },
  "account.backup_code": { group: "account", text: "signed in with a backup code from {device}" },
  "account.password_changed": { group: "account", text: "changed their password" },
  "account.password_reset": { group: "account", text: "chose a new password from an email link" },
  "account.two_step_on": { group: "account", text: "turned on two-step sign-in" },
  "account.two_step_off": { group: "account", text: "turned off two-step sign-in" },
  "account.new_backup_codes": { group: "account", text: "made new backup codes" },
  "account.renamed": { group: "people", text: "changed their name to {to}" },

  "user.role": { group: "people", text: "changed {target} from {from} to {to}" },
  "user.first_super_admin": { group: "people", text: "became the first Super Admin" },
  "user.verified": { group: "people", text: "confirmed the email address of {target} by hand" },
  "user.suspended": { group: "people", text: "suspended {target}" },
  "user.restored": { group: "people", text: "lifted the suspension of {target}" },
  "user.signed_out": { group: "people", text: "signed {target} out on every device" },
  "user.two_step_reset": { group: "people", text: "reset two-step sign-in for {target}" },
  "user.password_link": { group: "people", text: "sent a password link to {target}" },

  // Articles, shows and episodes. {kind} says which.
  "post.started": { group: "newsroom", text: "started the {kind} {target}" },
  "post.sent": { group: "newsroom", text: "sent the {kind} {target} for approval" },
  "post.taken_back": { group: "newsroom", text: "took back the {kind} {target}" },
  "post.sent_back": { group: "newsroom", text: "sent back the {kind} {target}: “{note}”" },
  "post.approved": { group: "newsroom", text: "approved and published the {kind} {target}" },
  "post.published": { group: "newsroom", text: "published the {kind} {target}" },
  "post.edited_live": { group: "newsroom", text: "edited the published {kind} {target}" },
  "post.unpublished": { group: "newsroom", text: "took the {kind} {target} off the site" },
  "post.archived": { group: "newsroom", text: "archived the {kind} {target}" },
  "post.restored": { group: "newsroom", text: "moved the {kind} {target} out of the archive" },
  "post.deleted": { group: "newsroom", text: "deleted the {kind} {target}" },
  "comment.moderated": { group: "newsroom", text: "marked a comment by {target} as {to}" },
  "category.created": { group: "newsroom", text: "added the category {target}" },
  "category.deleted": { group: "newsroom", text: "deleted the category {target}" },
  "tag.created": { group: "newsroom", text: "added the tag {target}" },
  "tag.deleted": { group: "newsroom", text: "deleted the tag {target}" },

  "email.failed": { group: "problem", text: "“{subject}” did not reach {target}: {reason}" },
} as const satisfies Record<string, { group: ActivityGroup; text: string }>;

export type ActivityAction = keyof typeof ACTIVITY;

export function actionsIn(group: ActivityGroup): ActivityAction[] {
  return (Object.keys(ACTIVITY) as ActivityAction[]).filter(
    (action) => ACTIVITY[action].group === group
  );
}
