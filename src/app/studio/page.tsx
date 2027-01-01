import Link from "next/link";
import { and, count, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { PostStatusPill } from "@/components/status-pill";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import { activityLog, comments, user as userTable } from "@/db/schema";
import { listArticlesForStudio } from "@/lib/articles/list";
import { canPublish, requireRole, STAFF_ROLES, type Role } from "@/lib/auth/dal";
import { emailReach } from "@/lib/email";
import { formatRelativeTime } from "@/lib/format";
import { listSentBack, listWaiting, type QueuedPost } from "@/lib/publishing/queue";

export default async function StudioDashboard() {
  const user = await requireRole(STAFF_ROLES);
  const isSuperAdmin = canPublish(user.role);
  const [queue, tasks, { articles }] = await Promise.all([
    isSuperAdmin ? listWaiting() : listSentBack(user.id),
    listTasks(user.role),
    listArticlesForStudio({ authorId: isSuperAdmin ? undefined : user.id, limit: 8 }),
  ]);

  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold text-ink">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <Link href="/studio/articles/new" className={buttonVariants()}>
          New article
        </Link>
      </div>

      {queue.length > 0 && (
        <section aria-labelledby="queue">
          <h2 id="queue" className="mb-2 font-display text-lg font-semibold text-ink">
            {isSuperAdmin ? "Waiting for your approval" : "Sent back to you"}
          </h2>
          <ul className="border-t border-line">
            {queue.map((post) => (
              <QueueItem key={post.id} post={post} showNote={!isSuperAdmin} />
            ))}
          </ul>
        </section>
      )}

      {tasks.length > 0 && (
        <section aria-labelledby="tasks">
          <h2 id="tasks" className="mb-2 font-display text-lg font-semibold text-ink">
            To do
          </h2>
          <ul className="border-t border-line text-[15px]">
            {tasks.map(({ text, href }) => (
              <li key={href} className="border-b border-line">
                <Link href={href} className="block py-3.5 text-ink hover:text-accent">
                  {text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="recent">
        <h2 id="recent" className="mb-2 font-display text-lg font-semibold text-ink">
          {isSuperAdmin ? "Changed last" : "Your articles"}
        </h2>
        {articles.length === 0 ? (
          <p className="border-t border-line py-5 text-[15px] text-muted">
            Nothing yet. Start with a new article.
            {!isSuperAdmin && " Readers see it once a Super Admin approves it."}
          </p>
        ) : (
          <ul className="border-t border-line">
            {articles.map((article) => (
              <li
                key={article.id}
                className="flex items-center justify-between gap-4 border-b border-line py-3"
              >
                <Link
                  href={`/studio/articles/${article.id}/edit`}
                  className="min-w-0 text-[15px] font-medium text-ink hover:text-accent"
                >
                  {article.title}
                  <span className="mt-0.5 block text-[13px] font-normal text-muted">
                    {formatRelativeTime(article.updatedAt)}
                  </span>
                </Link>
                <PostStatusPill post={article} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function QueueItem({ post, showNote }: { post: QueuedPost; showNote: boolean }) {
  return (
    <li className="border-b border-line py-3.5">
      <Link href={post.href} className="text-[15px] font-medium text-ink hover:text-accent">
        {post.title}
      </Link>
      {showNote && (
        <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-[15px] text-ink/80">
          {post.note}
        </p>
      )}
      <p className="mt-0.5 text-[13px] text-muted">
        {[post.kind, !showNote && post.writer, formatRelativeTime(post.changedAt)]
          .filter(Boolean)
          .join(", ")}
      </p>
    </li>
  );
}

/** What else this person can do something about, in words, with the page to do it on. */
async function listTasks(role: Role): Promise<{ text: string; href: string }[]> {
  const isSuperAdmin = canPublish(role);
  const yesterday = new Date(new Date().getTime() - 24 * 60 * 60 * 1000);

  const [[waiting], [failedEmails], [withoutTwoStep]] = await Promise.all([
    db.select({ total: count() }).from(comments).where(eq(comments.status, "pending")),
    db
      .select({ total: count() })
      .from(activityLog)
      .where(and(eq(activityLog.action, "email.failed"), gt(activityLog.createdAt, yesterday))),
    db
      .select({ total: count() })
      .from(userTable)
      .where(
        and(
          inArray(userTable.role, STAFF_ROLES),
          or(eq(userTable.twoFactorEnabled, false), isNull(userTable.twoFactorEnabled))
        )
      ),
  ]);

  return [
    waiting.total > 0 && {
      text: `${waiting.total} ${waiting.total === 1 ? "comment needs" : "comments need"} a decision`,
      href: "/studio/comments",
    },
    isSuperAdmin &&
      failedEmails.total > 0 && {
        text: `${failedEmails.total} ${failedEmails.total === 1 ? "email" : "emails"} failed since yesterday`,
        href: "/studio/activity?show=problem",
      },
    isSuperAdmin &&
      emailReach() !== "everyone" && {
        text: "Emails don’t reach your readers yet",
        href: "/studio/status",
      },
    isSuperAdmin &&
      withoutTwoStep.total > 0 && {
        text: `${withoutTwoStep.total} of your staff ${withoutTwoStep.total === 1 ? "hasn’t" : "haven’t"} set up two-step sign-in`,
        href: "/studio/users?show=staff",
      },
  ].filter((task) => task !== false);
}
