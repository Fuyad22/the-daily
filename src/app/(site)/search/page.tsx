import type { Metadata } from "next";
import { searchArticles } from "@/lib/articles/public";
import { searchEpisodes } from "@/lib/podcasts/public";
import { EpisodeRow } from "@/components/podcasts/episode-row";
import { ArticleCard } from "@/components/site/article-card";
import { ListingHeader } from "@/components/site/listing-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const [articles, episodes] = await Promise.all([
    searchArticles(query),
    searchEpisodes(query),
  ]);
  const count = articles.length + episodes.length;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <ListingHeader eyebrow={SITE_NAME} title="Search" />
      <form action="/search" className="mb-10 flex gap-2">
        <Input name="q" defaultValue={query} placeholder="Search…" autoFocus />
        <Button type="submit">Search</Button>
      </form>

      {query && (
        <p className="mb-6 text-sm text-muted">
          {count} result{count === 1 ? "" : "s"} for &ldquo;{query}&rdquo;
        </p>
      )}

      {episodes.length > 0 && (
        <section aria-labelledby="episodes" className="mb-12">
          <h2 id="episodes" className="mb-6 font-display text-2xl font-semibold text-ink">
            Podcast episodes
          </h2>
          <ul>
            {episodes.map((item) => (
              <EpisodeRow key={item.episode.id} item={item} withShow />
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col divide-y divide-line">
        {articles.map((article) => (
          <div key={article.id} className="py-8 first:pt-0">
            <ArticleCard article={article} />
          </div>
        ))}
      </section>
    </main>
  );
}
