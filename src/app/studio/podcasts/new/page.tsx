import Link from "next/link";
import { PodcastShowForm } from "@/components/editor/podcast-show-form";
import { EDITORIAL_ROLES, requireRole } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";

export default async function NewShowPage() {
  await requireRole(EDITORIAL_ROLES);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/studio/podcasts" className="text-sm text-muted hover:text-ink">
          Podcasts
        </Link>
        <h1 className="mt-1 font-display text-2xl font-semibold text-ink">New show</h1>
      </div>
      <PodcastShowForm canUploadImages={isBlobConfigured()} />
    </div>
  );
}
