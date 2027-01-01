ALTER TYPE "public"."podcast_status" ADD VALUE 'in_review' BEFORE 'published';--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "podcast_episodes" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "podcast_episodes" ADD COLUMN "created_by" text;--> statement-breakpoint
ALTER TABLE "podcast_shows" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "podcast_shows" ADD COLUMN "created_by" text;--> statement-breakpoint
ALTER TABLE "podcast_episodes" ADD CONSTRAINT "podcast_episodes_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "podcast_shows" ADD CONSTRAINT "podcast_shows_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
UPDATE "user" SET "role" = 'sub_admin' WHERE "role" IN ('author', 'editor', 'admin');
