import "server-only";
import { cache } from "react";
import { and, desc, eq, isNotNull, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { podcastEpisodes, podcastShows } from "@/db/schema";

export type PodcastShow = typeof podcastShows.$inferSelect;
export type PodcastEpisode = typeof podcastEpisodes.$inferSelect;
export type EpisodeWithShow = { episode: PodcastEpisode; show: PodcastShow };

// Everything readers and podcast apps see goes through this filter: both the
// episode and its show are published, and the release date has passed.
function isPublic() {
  return and(
    eq(podcastShows.status, "published"),
    eq(podcastEpisodes.status, "published"),
    lte(podcastEpisodes.publishedAt, new Date())
  );
}

function selectEpisodes() {
  return db
    .select({ episode: podcastEpisodes, show: podcastShows })
    .from(podcastEpisodes)
    .innerJoin(podcastShows, eq(podcastEpisodes.showId, podcastShows.id));
}

export const listPublishedShows = cache(async (): Promise<PodcastShow[]> => {
  return db.query.podcastShows.findMany({
    where: eq(podcastShows.status, "published"),
    orderBy: (show, { asc }) => asc(show.firstPublishedAt),
  });
});

export const getPublishedShow = cache(async (slug: string) => {
  return db.query.podcastShows.findFirst({
    where: and(eq(podcastShows.slug, slug), eq(podcastShows.status, "published")),
  });
});

export async function listPublishedEpisodes({
  showId,
  excludeId,
  audioOnly = false,
  limit,
}: {
  showId?: string;
  excludeId?: string;
  audioOnly?: boolean;
  limit: number;
}): Promise<EpisodeWithShow[]> {
  return selectEpisodes()
    .where(
      and(
        isPublic(),
        showId ? eq(podcastEpisodes.showId, showId) : undefined,
        excludeId ? ne(podcastEpisodes.id, excludeId) : undefined,
        audioOnly ? isNotNull(podcastEpisodes.audioUrl) : undefined
      )
    )
    .orderBy(desc(podcastEpisodes.publishedAt))
    .limit(limit);
}

export const getPublishedEpisode = cache(
  async (showSlug: string, episodeSlug: string): Promise<EpisodeWithShow | undefined> => {
    const [row] = await selectEpisodes()
      .where(
        and(isPublic(), eq(podcastShows.slug, showSlug), eq(podcastEpisodes.slug, episodeSlug))
      )
      .limit(1);
    return row;
  }
);

export async function searchEpisodes(query: string): Promise<EpisodeWithShow[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  return selectEpisodes()
    .where(
      and(
        isPublic(),
        sql`to_tsvector('english', ${podcastEpisodes.title} || ' ' || coalesce(${podcastEpisodes.summary}, '') || ' ' || ${podcastShows.title}) @@ websearch_to_tsquery('english', ${trimmed})`
      )
    )
    .orderBy(desc(podcastEpisodes.publishedAt))
    .limit(10);
}
