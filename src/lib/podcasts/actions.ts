"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { podcastEpisodes, podcastShows } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import type { ActionResult } from "@/lib/articles/actions";
import { isBlank, renderArticleContent } from "@/lib/articles/render";
import { canDelete } from "@/lib/publishing/rules";
import {
  announceSave,
  logSave,
  nextReviewNote,
  refusal,
  saveOptionsSchema,
  type SaveOptions,
} from "@/lib/publishing/save";
import { slugify, uniqueSlug } from "@/lib/slug";
import { isUuid } from "@/lib/uuid";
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

// Podcasts have no archive.
const optionsSchema = saveOptionsSchema.extend({
  status: z.enum(["draft", "in_review", "published"]),
});

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const SHOW_GONE = { error: "This show no longer exists." };
const EPISODE_GONE = { error: "This episode no longer exists." };

const showInStudio = (id: string) => `/studio/podcasts/${id}`;
const episodeInStudio = (showId: string, id: string) => `/studio/podcasts/${showId}/episodes/${id}`;

function firstIssue(error?: z.ZodError): { error: string } {
  return { error: error?.issues[0]?.message ?? "Something in the form isn’t valid." };
}

/**
 * Creates a show (id null) or updates one, and leaves it in `options.status`. Saving
 * and publishing are one step so unsaved edits can't be left behind.
 */
export async function saveShow(
  id: string | null,
  input: ShowInput,
  options: SaveOptions
): Promise<ActionResult<{ id: string; updatedAt: Date }>> {
  const user = await requireRole(STAFF_ROLES);
  const parsed = showSchema.safeParse(input);
  const parsedOptions = optionsSchema.safeParse(options);
  if (!parsed.success) return firstIssue(parsed.error);
  if (!parsedOptions.success) return firstIssue(parsedOptions.error);
  const data = parsed.data;
  const { status, note } = parsedOptions.data;

  if (status !== "draft" && !data.coverImageUrl) {
    return { error: "Add cover art first. Podcast apps refuse shows without it." };
  }

  const before = id ? await findShow(id) : undefined;
  if (id && !before) return SHOW_GONE;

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
    firstPublishedAt: before?.firstPublishedAt ?? (status === "published" ? new Date() : null),
    slug: before?.firstPublishedAt
      ? before.slug
      : await uniqueSlug(slugify(data.title, "show"), (slug) => showSlugTaken(slug, id)),
  };

  const result = await db.transaction(async (tx) => {
    const existing = id ? await lockShow(tx, id, user.id) : undefined;
    if (id && !existing) return SHOW_GONE;
    const error = refusal(user.role, existing, parsedOptions.data);
    if (error) return { error };

    const reviewNote = nextReviewNote(user.role, existing, parsedOptions.data);
    const returning = { id: podcastShows.id, updatedAt: podcastShows.updatedAt };
    const [saved] = existing
      ? await tx
          .update(podcastShows)
          .set({ ...values, reviewNote })
          .where(eq(podcastShows.id, existing.id))
          .returning(returning)
      : await tx
          .insert(podcastShows)
          .values({ ...values, reviewNote, createdBy: user.id })
          .returning(returning);

    const save = {
      kind: "show",
      id: saved.id,
      title: data.title,
      from: existing?.status ?? null,
      to: status,
      note,
    } as const;
    await logSave(user, save, tx);
    return { saved, save, writerIds: existing?.createdBy ? [existing.createdBy] : [] };
  });
  if ("error" in result) return result;

  const { saved, save, writerIds } = result;
  announceSave(user, { ...save, path: showInStudio(saved.id), writerIds });
  revalidatePath("/", "layout");
  return saved;
}

/** For someone who wants to change a show or an episode that is waiting for approval. */
export async function takeBackPodcast(kind: "show" | "episode", id: string): Promise<ActionResult> {
  const user = await requireRole(STAFF_ROLES);

  const error = await db.transaction(async (tx) => {
    const post = kind === "show" ? await lockShow(tx, id, user.id) : await lockEpisode(tx, id, user.id);
    if (post?.status !== "in_review" || !post.isMine) {
      return { error: "It isn’t waiting for approval any more. Reload the page to see why." };
    }
    const table = kind === "show" ? podcastShows : podcastEpisodes;
    await tx.update(table).set({ status: "draft" }).where(eq(table.id, id));
    await logSave(user, { kind, id, title: post.title, from: "in_review", to: "draft" }, tx);
  });
  if (error) return error;

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteShow(id: string): Promise<ActionResult> {
  const user = await requireRole(STAFF_ROLES);

  const error = await db.transaction(async (tx) => {
    const show = await lockShow(tx, id, user.id);
    if (!show) return SHOW_GONE;
    if (!canDelete(user.role, { ...show, wasPublic: Boolean(show.firstPublishedAt) })) {
      return { error: "Only a Super Admin can delete it now." };
    }
    const [episode] = await tx
      .select({ id: podcastEpisodes.id })
      .from(podcastEpisodes)
      .where(eq(podcastEpisodes.showId, id))
      .limit(1);
    if (episode) return { error: "Delete the show’s episodes first." };

    await tx.delete(podcastShows).where(eq(podcastShows.id, id));
    await logDeletion(user, "show", show, tx);
  });
  if (error) return error;

  revalidatePath("/studio/podcasts");
  return { ok: true };
}

/** Same contract as saveShow. Also returns the release date it settled on. */
export async function saveEpisode(
  showId: string,
  id: string | null,
  input: EpisodeInput,
  options: SaveOptions
): Promise<ActionResult<{ id: string; updatedAt: Date; publishedAt: Date | null }>> {
  const user = await requireRole(STAFF_ROLES);
  const parsed = episodeSchema.safeParse(input);
  const parsedOptions = optionsSchema.safeParse(options);
  if (!parsed.success) return firstIssue(parsed.error);
  if (!parsedOptions.success) return firstIssue(parsedOptions.error);
  const data = parsed.data;
  const { status, note } = parsedOptions.data;

  const show = await findShow(showId);
  if (!show) return SHOW_GONE;
  const before = id ? await findEpisode(id) : undefined;
  if (id && before?.showId !== show.id) return EPISODE_GONE;

  const youtubeId = data.youtubeUrl ? parseYouTubeId(data.youtubeUrl) : null;
  if (data.youtubeUrl && !youtubeId) {
    return { error: "That YouTube link doesn't point to a video. Copy it from the video's Share button." };
  }
  if (status !== "draft" && !data.audioUrl && !youtubeId) {
    return { error: "Add an audio file or a YouTube link first." };
  }

  // Asking the server of the audio file can take seconds, so that happens before
  // the row is locked.
  let audio = { type: before?.audioType ?? null, bytes: before?.audioBytes ?? null };
  if (!data.audioUrl) {
    audio = { type: null, bytes: null };
  } else if (data.audioUrl !== before?.audioUrl || !audio.bytes) {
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
    firstPublishedAt: before?.firstPublishedAt ?? (status === "published" ? new Date() : null),
    slug: before?.firstPublishedAt
      ? before.slug
      : await uniqueSlug(slugify(data.title, "episode"), (slug) =>
          episodeSlugTaken(show.id, slug, id)
        ),
  };

  const result = await db.transaction(async (tx) => {
    const existing = id ? await lockEpisode(tx, id, user.id) : undefined;
    if (id && !existing) return EPISODE_GONE;
    const error = refusal(user.role, existing, parsedOptions.data);
    if (error) return { error };

    const reviewNote = nextReviewNote(user.role, existing, parsedOptions.data);
    const returning = { id: podcastEpisodes.id, updatedAt: podcastEpisodes.updatedAt };
    const [saved] = existing
      ? await tx
          .update(podcastEpisodes)
          .set({ ...values, reviewNote })
          .where(eq(podcastEpisodes.id, existing.id))
          .returning(returning)
      : await tx
          .insert(podcastEpisodes)
          .values({ ...values, reviewNote, showId: show.id, createdBy: user.id })
          .returning(returning);

    const save = {
      kind: "episode",
      id: saved.id,
      title: data.title,
      from: existing?.status ?? null,
      to: status,
      note,
    } as const;
    await logSave(user, save, tx);
    return { saved, save, writerIds: existing?.createdBy ? [existing.createdBy] : [] };
  });
  if ("error" in result) return result;

  const { saved, save, writerIds } = result;
  announceSave(user, { ...save, path: episodeInStudio(show.id, saved.id), writerIds });
  revalidatePath("/", "layout");
  return { ...saved, publishedAt };
}

export async function deleteEpisode(id: string): Promise<ActionResult> {
  const user = await requireRole(STAFF_ROLES);

  const result = await db.transaction(async (tx) => {
    const episode = await lockEpisode(tx, id, user.id);
    if (!episode) return EPISODE_GONE;
    if (!canDelete(user.role, { ...episode, wasPublic: Boolean(episode.firstPublishedAt) })) {
      return { error: "Only a Super Admin can delete it now." };
    }
    await tx.delete(podcastEpisodes).where(eq(podcastEpisodes.id, id));
    await logDeletion(user, "episode", episode, tx);
    return episode;
  });
  if ("error" in result) return result;

  revalidatePath(showInStudio(result.showId));
  return { ok: true };
}

async function logDeletion(
  actor: { id: string; name: string },
  kind: "show" | "episode",
  { id, title }: { id: string; title: string },
  tx: Tx
) {
  await logActivity(
    { action: "post.deleted", actor, target: { id, name: title }, detail: { kind } },
    tx
  );
}

async function findShow(id: string) {
  if (!isUuid(id)) return undefined;
  return db.query.podcastShows.findFirst({ where: eq(podcastShows.id, id) });
}

async function findEpisode(id: string) {
  if (!isUuid(id)) return undefined;
  return db.query.podcastEpisodes.findFirst({ where: eq(podcastEpisodes.id, id) });
}

/** These two keep the row as it is until the change is made, so that two people can't decide at once. */
async function lockShow(tx: Tx, id: string, userId: string) {
  if (!isUuid(id)) return undefined;
  const [show] = await tx.select().from(podcastShows).where(eq(podcastShows.id, id)).for("update");
  return show && { ...show, isMine: show.createdBy === userId };
}

async function lockEpisode(tx: Tx, id: string, userId: string) {
  if (!isUuid(id)) return undefined;
  const [episode] = await tx
    .select()
    .from(podcastEpisodes)
    .where(eq(podcastEpisodes.id, id))
    .for("update");
  return episode && { ...episode, isMine: episode.createdBy === userId };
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
  const html = renderArticleContent(json);
  return isBlank(html) ? null : html;
}
