import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PodcastEpisodeForm } from "@/components/editor/podcast-episode-form";
import { canPublish, requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";
import { getShowForStudio } from "@/lib/podcasts/data";

export const metadata: Metadata = { title: "New episode" };

export default async function NewEpisodePage({
  params,
}: PageProps<"/studio/podcasts/[showId]/episodes/new">) {
  const user = await requireRole(STAFF_ROLES);
  const { showId } = await params;
  const show = await getShowForStudio(showId);
  if (!show) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/studio/podcasts/${show.id}`} className="text-sm text-muted hover:text-ink">
          {show.title}
        </Link>
        <h1 className="mt-1 font-display text-2xl font-semibold text-ink">New episode</h1>
      </div>
      <PodcastEpisodeForm
        showId={show.id}
        canPublish={canPublish(user.role)}
        canUploadImages={isBlobConfigured()}
      />
    </div>
  );
}
