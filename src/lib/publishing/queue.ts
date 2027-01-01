import "server-only";
import { and, eq, inArray, isNotNull, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { articleAuthors, articles, podcastEpisodes, podcastShows } from "@/db/schema";

export type QueuedPost = {
  id: string;
  title: string;
  /** What it is, for the line below the title. */
  kind: string;
  href: string;
  writer: string | null;
  note: string | null;
  changedAt: Date;
};

const NAME = { columns: { name: true } } as const;
const POST = { id: true, title: true, reviewNote: true, updatedAt: true } as const;
const MOST = 50;

/** What waits for a Super Admin's approval. Who has waited longest comes first. */
export async function listWaiting(): Promise<QueuedPost[]> {
  const posts = await findPosts({
    article: eq(articles.status, "in_review"),
    show: eq(podcastShows.status, "in_review"),
    episode: eq(podcastEpisodes.status, "in_review"),
  });
  return posts.sort((a, b) => a.changedAt.getTime() - b.changedAt.getTime());
}

/** This person's drafts that a Super Admin sent back, the latest first. */
export async function listSentBack(userId: string): Promise<QueuedPost[]> {
  const ownArticles = db
    .select({ id: articleAuthors.articleId })
    .from(articleAuthors)
    .where(eq(articleAuthors.userId, userId));

  const posts = await findPosts({
    article: and(
      eq(articles.status, "draft"),
      isNotNull(articles.reviewNote),
      inArray(articles.id, ownArticles)
    ),
    show: and(
      eq(podcastShows.status, "draft"),
      isNotNull(podcastShows.reviewNote),
      eq(podcastShows.createdBy, userId)
    ),
    episode: and(
      eq(podcastEpisodes.status, "draft"),
      isNotNull(podcastEpisodes.reviewNote),
      eq(podcastEpisodes.createdBy, userId)
    ),
  });
  return posts.sort((a, b) => b.changedAt.getTime() - a.changedAt.getTime());
}

async function findPosts(
  where: Record<"article" | "show" | "episode", SQL | undefined>
): Promise<QueuedPost[]> {
  const [articleRows, showRows, episodeRows] = await Promise.all([
    db.query.articles.findMany({
      columns: POST,
      with: { category: NAME, authors: { with: { user: NAME } } },
      where: where.article,
      limit: MOST,
    }),
    db.query.podcastShows.findMany({
      columns: POST,
      with: { creator: NAME },
      where: where.show,
      limit: MOST,
    }),
    db.query.podcastEpisodes.findMany({
      columns: { ...POST, showId: true },
      with: { creator: NAME, show: { columns: { title: true } } },
      where: where.episode,
      limit: MOST,
    }),
  ]);

  return [
    ...articleRows.map((row) => ({
      ...common(row),
      kind: row.category.name,
      href: `/studio/articles/${row.id}/edit`,
      writer: row.authors.map((author) => author.user.name).join(", ") || null,
    })),
    ...showRows.map((row) => ({
      ...common(row),
      kind: "Podcast show",
      href: `/studio/podcasts/${row.id}`,
      writer: row.creator?.name ?? null,
    })),
    ...episodeRows.map((row) => ({
      ...common(row),
      kind: `Episode of ${row.show.title}`,
      href: `/studio/podcasts/${row.showId}/episodes/${row.id}`,
      writer: row.creator?.name ?? null,
    })),
  ];
}

function common(row: { id: string; title: string; reviewNote: string | null; updatedAt: Date }) {
  return { id: row.id, title: row.title, note: row.reviewNote, changedAt: row.updatedAt };
}
