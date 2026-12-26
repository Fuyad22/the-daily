"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { podcastEpisodes, podcastShows, type PodcastStatus } from "@/db/schema";
import { EDITORIAL_ROLES, requireRole } from "@/lib/auth/dal";
import type { ActionResult } from "@/lib/articles/actions";
import { renderArticleContent } from "@/lib/articles/render";
import { slugify, uniqueSlug } from "@/lib/slug";
import { inspectAudioUrl } from "./audio";
import { PODCAST_CATEGORIES } from "./categories";
import { parseYouTubeId } from "./youtube";

// These end up in links, images and the feed, so nothing but https gets in.
const httpsLink = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => value === "" || /^https:\/\/\S+$/i.test(value) && URL.canParse(value), {
    message: "Links must be complete and start with https://.",
  });

const showSchema = z.object({
  title: z.string().trim().min(1, "Give the show a name.").max(150),
  description: z.string().trim().min(1, "Describe the show in a sentence or two.").max(4000),
  hosts: z.string().trim().max(200),
  language: z.enum(["bn", "en"]),
  category: z.string().refine((value) => PODCAST_CATEGORIES.includes(value), "Choose a category."),
  coverImageUrl: httpsLink,
  isExplicit: z.boolean(),
  ownerEmail: z.union([z.literal(""), z.email("That contact email doesn't look right.")]),
  applePodcastsUrl: httpsLink,
  spotifyUrl: httpsLink,
  youtubeUrl: httpsLink,
});

const episodeSchema = z.object({
  title: z.string().trim().min(1, "Give the episode a title.").max(200),
  summary: z.string().trim().max(500),
  notesJson: z.record(z.string(), z.unknown()),
  audioUrl: httpsLink,
  durationSeconds: z.number().int().positive().max(86_400).nullable(),
  youtubeUrl: z.string().trim().max(500),
  imageUrl: httpsLink,
  seasonNumber: z.number().int().positive().max(999).nullable(),
  episodeNumber: z.number().int().positive().max(99_999).nullable(),
  episodeType: z.enum(["full", "trailer", "bonus"]),
  isExplicit: z.boolean(),
  publishedAt: z.iso.datetime().nullable(),
});

export type ShowInput = z.infer<typeof showSchema>;
export type EpisodeInput = z.infer<typeof episodeSchema>;

const idSchema = z.uuid();
const statusSchema = z.enum(["draft", "published"]);

function firstIssue(error: z.ZodError): { error: string } {
  return { error: error.issues[0]?.message ?? "Something in the form isn't valid." };
}

function refreshPages() {
  revalidatePath("/", "layout");
}

/**
 * Creates a show (id null) or updates one, and leaves it in `status`. Saving
 * and publishing are one step so unsaved edits can't be left behind.
 */
export async function saveShow(
  id: string | null,
  input: ShowInput,
  status: PodcastStatus
): Promise<ActionResult<{ id: string }>> {
  await requireRole(EDITORIAL_ROLES);
  const parsed = showSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  if (!statusSchema.safeParse(status).success) return { error: "Unknown status." };
  const data = parsed.data;

  if (status === "published" && !data.coverImageUrl) {
    return { error: "Add cover art before you publish the show. Podcast apps refuse shows without it." };
  }

  const existing = id ? await findShow(id) : undefined;
  if (id && !existing) return { error: "Show not found." };

  const values = {
    title: data.title,
    description: data.description,
    hosts: data.hosts || null,
    language: data.language,
    category: data.category,
    coverImageUrl: data.coverImageUrl || null,
    isExplicit: data.isExplicit,
    ownerEmail: data.ownerEmail || null,
    applePodcastsUrl: data.applePodcastsUrl || null,
    spotifyUrl: data.spotifyUrl || null,
    youtubeUrl: data.youtubeUrl || null,
    status,
    firstPublishedAt: existing?.firstPublishedAt ?? (status === "published" ? new Date() : null),
    slug: existing?.firstPublishedAt
      ? existing.slug
      : await uniqueSlug(slugify(data.title, "show"), (slug) => showSlugTaken(slug, id)),
  };

  const [saved] = existing
    ? await db
        .update(podcastShows)
        .set(values)
        .where(eq(podcastShows.id, existing.id))
        .returning({ id: podcastShows.id })
    : await db.insert(podcastShows).values(values).returning({ id: podcastShows.id });

  refreshPages();
  return { id: saved.id };
}

export async function deleteShow(id: string): Promise<ActionResult> {
  await requireRole(EDITORIAL_ROLES);
  const show = await findShow(id);
  if (!show) return { error: "Show not found." };

  const episode = await db.query.podcastEpisodes.findFirst({
    where: eq(podcastEpisodes.showId, show.id),
    columns: { id: true },
  });
  if (episode) return { error: "Delete the show's episodes first." };

  await db.delete(podcastShows).where(eq(podcastShows.id, show.id));
  refreshPages();
  return { ok: true };
}

/** Same contract as saveShow. Also returns the release date it settled on. */
export async function saveEpisode(
  showId: string,
  id: string | null,
  input: EpisodeInput,
  status: PodcastStatus
): Promise<ActionResult<{ id: string; publishedAt: Date | null }>> {
  await requireRole(EDITORIAL_ROLES);
  const parsed = episodeSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  if (!statusSchema.safeParse(status).success) return { error: "Unknown status." };
  const data = parsed.data;

  const show = await findShow(showId);
  if (!show) return { error: "Show not found." };
  const existing = id ? await findEpisode(id) : undefined;
  if (id && existing?.showId !== show.id) return { error: "Episode not found." };

  const youtubeId = data.youtubeUrl ? parseYouTubeId(data.youtubeUrl) : null;
  if (data.youtubeUrl && !youtubeId) {
    return { error: "That YouTube link doesn't point to a video. Copy it from the video's Share button." };
  }
  if (status === "published" && !data.audioUrl && !youtubeId) {
    return { error: "Add an audio file or a YouTube link before you publish." };
  }

  let audio = { type: existing?.audioType ?? null, bytes: existing?.audioBytes ?? null };
  if (!data.audioUrl) {
    audio = { type: null, bytes: null };
  } else if (data.audioUrl !== existing?.audioUrl || !audio.bytes) {
    const file = await inspectAudioUrl(data.audioUrl);
    if ("error" in file) return file;
    audio = file;
  }

  // Published without a release date means released now.
  const publishedAt = data.publishedAt
    ? new Date(data.publishedAt)
    : status === "published"
      ? new Date()
      : null;
  const values = {
    title: data.title,
    summary: data.summary || null,
    notesJson: data.notesJson,
    notesHtml: renderNotes(data.notesJson),
    audioUrl: data.audioUrl || null,
    audioType: audio.type,
    audioBytes: audio.bytes,
    durationSeconds: data.audioUrl ? data.durationSeconds : null,
    youtubeId,
    imageUrl: data.imageUrl || null,
    seasonNumber: data.seasonNumber,
    episodeNumber: data.episodeNumber,
    episodeType: data.episodeType,
    isExplicit: data.isExplicit,
    status,
    publishedAt,
    firstPublishedAt: existing?.firstPublishedAt ?? (status === "published" ? new Date() : null),
    slug: existing?.firstPublishedAt
      ? existing.slug
      : await uniqueSlug(slugify(data.title, "episode"), (slug) =>
          episodeSlugTaken(show.id, slug, id)
        ),
  };

  const [saved] = existing
    ? await db
        .update(podcastEpisodes)
        .set(values)
        .where(eq(podcastEpisodes.id, existing.id))
        .returning({ id: podcastEpisodes.id })
    : await db
        .insert(podcastEpisodes)
        .values({ ...values, showId: show.id })
        .returning({ id: podcastEpisodes.id });

  refreshPages();
  return { id: saved.id, publishedAt };
}

export async function deleteEpisode(id: string): Promise<ActionResult> {
  await requireRole(EDITORIAL_ROLES);
  const episode = await findEpisode(id);
  if (!episode) return { error: "Episode not found." };

  await db.delete(podcastEpisodes).where(eq(podcastEpisodes.id, episode.id));
  refreshPages();
  return { ok: true };
}

async function findShow(id: string) {
  if (!idSchema.safeParse(id).success) return undefined;
  return db.query.podcastShows.findFirst({ where: eq(podcastShows.id, id) });
}

async function findEpisode(id: string) {
  if (!idSchema.safeParse(id).success) return undefined;
  return db.query.podcastEpisodes.findFirst({ where: eq(podcastEpisodes.id, id) });
}

async function showSlugTaken(slug: string, excludeId: string | null): Promise<boolean> {
  const taken = await db.query.podcastShows.findFirst({
    where: and(
      eq(podcastShows.slug, slug),
      excludeId ? ne(podcastShows.id, excludeId) : undefined
    ),
    columns: { id: true },
  });
  return Boolean(taken);
}

async function episodeSlugTaken(
  showId: string,
  slug: string,
  excludeId: string | null
): Promise<boolean> {
  const taken = await db.query.podcastEpisodes.findFirst({
    where: and(
      eq(podcastEpisodes.showId, showId),
      eq(podcastEpisodes.slug, slug),
      excludeId ? ne(podcastEpisodes.id, excludeId) : undefined
    ),
    columns: { id: true },
  });
  return Boolean(taken);
}

/** Null when the editor was left empty, so pages can skip the section. */
function renderNotes(json: Record<string, unknown>): string | null {
  if (!json.type) return null;
  const html = renderArticleContent(json);
  const hasContent = html.replace(/<[^>]*>/g, "").trim() !== "" || html.includes("<img");
  return hasContent ? html : null;
}
