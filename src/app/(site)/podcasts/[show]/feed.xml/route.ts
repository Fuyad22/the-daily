import { buildPodcastFeed } from "@/lib/podcasts/feed";
import { getPublishedShow, listPublishedEpisodes } from "@/lib/podcasts/public";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ show: string }> }
) {
  const { show: slug } = await params;
  const show = await getPublishedShow(slug);
  if (!show) return new Response("Not found", { status: 404 });

  const episodes = await listPublishedEpisodes({ showId: show.id, audioOnly: true, limit: 300 });

  return new Response(
    buildPodcastFeed(
      show,
      episodes.map(({ episode }) => episode)
    ),
    {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        // Podcast apps ask for this every few minutes, all day long.
        "Cache-Control": "public, max-age=300",
      },
    }
  );
}
