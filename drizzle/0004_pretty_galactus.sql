CREATE TYPE "public"."podcast_episode_type" AS ENUM('full', 'trailer', 'bonus');--> statement-breakpoint
CREATE TYPE "public"."podcast_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "podcast_episodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"show_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"notes_json" jsonb,
	"notes_html" text,
	"audio_url" text,
	"audio_type" text,
	"audio_bytes" integer,
	"duration_seconds" integer,
	"youtube_id" text,
	"image_url" text,
	"season_number" integer,
	"episode_number" integer,
	"episode_type" "podcast_episode_type" DEFAULT 'full' NOT NULL,
	"is_explicit" boolean DEFAULT false NOT NULL,
	"status" "podcast_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"first_published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "podcast_episodes_show_slug_unique" UNIQUE("show_id","slug")
);
--> statement-breakpoint
CREATE TABLE "podcast_shows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"hosts" text,
	"language" text DEFAULT 'bn' NOT NULL,
	"category" text DEFAULT 'News' NOT NULL,
	"cover_image_url" text,
	"is_explicit" boolean DEFAULT false NOT NULL,
	"owner_email" text,
	"apple_podcasts_url" text,
	"spotify_url" text,
	"youtube_url" text,
	"status" "podcast_status" DEFAULT 'draft' NOT NULL,
	"first_published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "podcast_shows_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "podcast_episodes" ADD CONSTRAINT "podcast_episodes_show_id_podcast_shows_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."podcast_shows"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "podcast_episodes_published_at_idx" ON "podcast_episodes" USING btree ("published_at");