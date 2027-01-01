import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { podcastEpisodes, podcastShows } from "@/db/schema";
import { isUuid } from "@/lib/uuid";

const CREATOR = { columns: { name: true } } as const;

export async function listShowsForStudio() {
  return db.query.podcastShows.findMany({
    with: { episodes: { columns: { id: true } } },
    orderBy: desc(podcastShows.updatedAt),
  });
}

export async function getShowForStudio(id: string) {
  if (!isUuid(id)) return undefined;
  return db.query.podcastShows.findFirst({
    where: eq(podcastShows.id, id),
    with: {
      creator: CREATOR,
      episodes: {
        orderBy: desc(
          sql`coalesce(${podcastEpisodes.publishedAt}, ${podcastEpisodes.createdAt})`
        ),
      },
    },
  });
}

export async function getEpisodeForStudio(id: string) {
  if (!isUuid(id)) return undefined;
  return db.query.podcastEpisodes.findFirst({
    where: eq(podcastEpisodes.id, id),
    with: { show: true, creator: CREATOR },
  });
}
