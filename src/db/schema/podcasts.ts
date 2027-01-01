import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const podcastStatusEnum = pgEnum("podcast_status", ["draft", "in_review", "published"]);
export type PodcastStatus = (typeof podcastStatusEnum.enumValues)[number];

// The three values Apple's <itunes:episodeType> accepts.
export const podcastEpisodeTypeEnum = pgEnum("podcast_episode_type", ["full", "trailer", "bonus"]);
export type PodcastEpisodeType = (typeof podcastEpisodeTypeEnum.enumValues)[number];

export const podcastShows = pgTable("podcast_shows", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Follows the title until firstPublishedAt is set, then stays fixed: it's
  // part of the feed address that podcast apps store. Episodes work the same.
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  hosts: text("hosts"),
  language: text("language").notNull().default("bn"),
  // One of PODCAST_CATEGORIES, e.g. "News" or "News > Politics".
  category: text("category").notNull().default("News"),
  coverImageUrl: text("cover_image_url"),
  isExplicit: boolean("is_explicit").notNull().default(false),
  // Public in the feed: directories use it to confirm who owns the show.
  ownerEmail: text("owner_email"),
  applePodcastsUrl: text("apple_podcasts_url"),
  spotifyUrl: text("spotify_url"),
  youtubeUrl: text("youtube_url"),
  status: podcastStatusEnum("status").notNull().default("draft"),
  // The same as for articles. Episodes have both of these too.
  reviewNote: text("review_note"),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  firstPublishedAt: timestamp("first_published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const podcastEpisodes = pgTable(
  "podcast_episodes",
  {
    // Doubles as the feed's <guid>, which must never change for an episode.
    id: uuid("id").primaryKey().defaultRandom(),
    showId: uuid("show_id")
      .notNull()
      .references(() => podcastShows.id),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    notesJson: jsonb("notes_json").$type<Record<string, unknown>>(),
    notesHtml: text("notes_html"),
    // An episode can have audio, a YouTube video, or both. Only episodes with
    // audio go into the RSS feed.
    audioUrl: text("audio_url"),
    audioType: text("audio_type"),
    audioBytes: integer("audio_bytes"),
    durationSeconds: integer("duration_seconds"),
    youtubeId: text("youtube_id"),
    imageUrl: text("image_url"),
    seasonNumber: integer("season_number"),
    episodeNumber: integer("episode_number"),
    episodeType: podcastEpisodeTypeEnum("episode_type").notNull().default("full"),
    isExplicit: boolean("is_explicit").notNull().default(false),
    status: podcastStatusEnum("status").notNull().default("draft"),
    reviewNote: text("review_note"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    // The release date readers see. A future date on a published episode
    // schedules it.
    publishedAt: timestamp("published_at", { withTimezone: true }),
    firstPublishedAt: timestamp("first_published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique("podcast_episodes_show_slug_unique").on(table.showId, table.slug),
    index("podcast_episodes_published_at_idx").on(table.publishedAt),
  ]
);

export const podcastShowsRelations = relations(podcastShows, ({ one, many }) => ({
  episodes: many(podcastEpisodes),
  creator: one(user, {
    fields: [podcastShows.createdBy],
    references: [user.id],
  }),
}));

export const podcastEpisodesRelations = relations(podcastEpisodes, ({ one }) => ({
  show: one(podcastShows, {
    fields: [podcastEpisodes.showId],
    references: [podcastShows.id],
  }),
  creator: one(user, {
    fields: [podcastEpisodes.createdBy],
    references: [user.id],
  }),
}));
