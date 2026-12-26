import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { EpisodeRow } from "@/components/podcasts/episode-row";
import { ShowCover } from "@/components/podcasts/show-cover";
import { JsonLd } from "@/components/site/json-ld";
import { langOf } from "@/lib/lang";
import { feedUrl } from "@/lib/podcasts/feed";
import { showPath } from "@/lib/podcasts/paths";
import { getPublishedShow, listPublishedEpisodes } from "@/lib/podcasts/public";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ show: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { show: slug } = await params;
  const show = await getPublishedShow(slug);
  if (!show) return {};

  const description = show.description.slice(0, 200);
  const images = show.coverImageUrl ? [show.coverImageUrl] : undefined;
  return {
    title: show.title,
    description,
    alternates: {
      canonical: showPath(show),
      types: { "application/rss+xml": [{ url: feedUrl(show), title: show.title }] },
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: show.title,
      description,
      url: showPath(show),
      images,
    },
    twitter: { card: "summary", title: show.title, description, images },
  };
}

export default async function ShowPage({ params }: Props) {
  const { show: slug } = await params;
  const show = await getPublishedShow(slug);
  if (!show) notFound();

  const episodes = await listPublishedEpisodes({ showId: show.id, limit: 200 });
  const hasAudio = episodes.some(({ episode }) => episode.audioUrl);

  const listenOn = [
    { name: "Apple Podcasts", href: show.applePodcastsUrl },
    { name: "Spotify", href: show.spotifyUrl },
    { name: "YouTube", href: show.youtubeUrl },
    { name: "RSS feed", href: hasAudio ? feedUrl(show) : null },
  ].filter((link): link is { name: string; href: string } => Boolean(link.href));

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "PodcastSeries",
          name: show.title,
          description: show.description,
          url: `${SITE_URL}${showPath(show)}`,
          image: show.coverImageUrl ?? undefined,
          inLanguage: show.language,
          webFeed: hasAudio ? feedUrl(show) : undefined,
          publisher: { "@type": "Organization", name: SITE_NAME },
        }}
      />

      <header className="mb-10 grid gap-8 border-b border-line pb-10 md:grid-cols-[16rem_1fr] md:gap-12">
        {show.coverImageUrl && (
          <ShowCover url={show.coverImageUrl} className="w-full max-w-64" />
        )}
        <div className="flex flex-col items-start justify-center gap-4">
          <Link href="/podcasts" className="label text-ink">
            Podcast
          </Link>
          <h1
            lang={langOf(show.title)}
            className="font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl"
          >
            {show.title}
          </h1>
          <p
            lang={langOf(show.description)}
            className="max-w-2xl whitespace-pre-line font-serif text-lg text-muted"
          >
            {show.description}
          </p>
          {show.hosts && (
            <p className="text-sm text-muted">
              Hosted by{" "}
              <span lang={langOf(show.hosts)} className="font-medium text-ink">
                {show.hosts}
              </span>
            </p>
          )}
          {listenOn.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {listenOn.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.href}
                    className="block rounded-full border border-line px-4 py-1.5 text-sm font-medium text-ink hover:border-ink"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <section aria-labelledby="episodes">
        <h2 id="episodes" className="mb-6 font-display text-2xl font-semibold text-ink">
          Episodes
        </h2>
        {episodes.length === 0 ? (
          <p className="text-muted">The first episode is on its way.</p>
        ) : (
          <ul className="max-w-3xl">
            {episodes.map((item) => (
              <EpisodeRow key={item.episode.id} item={item} withSummary />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
