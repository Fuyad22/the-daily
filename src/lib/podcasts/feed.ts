import "server-only";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { escapeXml } from "@/lib/xml";
import { splitCategory } from "./categories";
import type { PodcastEpisode, PodcastShow } from "./public";

export function feedUrl(show: Pick<PodcastShow, "slug">): string {
  return `${SITE_URL}/podcasts/${show.slug}/feed.xml`;
}

function tag(name: string, value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  return `<${name}>${escapeXml(String(value))}</${name}>`;
}

function imageTag(url: string | null): string {
  return url ? `<itunes:image href="${escapeXml(new URL(url).href)}"/>` : "";
}

// Apple asks for RFC 2822 dates with a numeric time zone.
function pubDate(date: Date): string {
  return date.toUTCString().replace("GMT", "+0000");
}

function categoryTag(value: string): string {
  const { category, subcategory } = splitCategory(value);
  const name = escapeXml(category);
  return subcategory
    ? `<itunes:category text="${name}"><itunes:category text="${escapeXml(subcategory)}"/></itunes:category>`
    : `<itunes:category text="${name}"/>`;
}

function itemXml(show: PodcastShow, episode: PodcastEpisode): string {
  if (!episode.audioUrl || !episode.audioType || !episode.publishedAt) return "";
  const summary = episode.summary || episode.title;

  return [
    "<item>",
    tag("title", episode.title),
    tag("link", `${SITE_URL}/podcasts/${show.slug}/${episode.slug}`),
    `<guid isPermaLink="false">${episode.id}</guid>`,
    tag("pubDate", pubDate(episode.publishedAt)),
    // href rather than the raw string: Apple accepts ASCII addresses only, and
    // this percent-encodes spaces and Bangla file names.
    `<enclosure url="${escapeXml(new URL(episode.audioUrl).href)}" length="${episode.audioBytes ?? 0}" type="${episode.audioType}"/>`,
    tag("description", summary),
    episode.notesHtml
      ? `<content:encoded><![CDATA[${episode.notesHtml.replaceAll("]]>", "]]&gt;")}]]></content:encoded>`
      : "",
    tag("itunes:duration", episode.durationSeconds),
    tag("itunes:explicit", String(episode.isExplicit)),
    tag("itunes:season", episode.seasonNumber),
    tag("itunes:episode", episode.episodeNumber),
    tag("itunes:episodeType", episode.episodeType),
    imageTag(episode.imageUrl),
    "</item>",
  ]
    .filter(Boolean)
    .join("\n");
}

/** The show's RSS feed, in the form Apple Podcasts and Spotify read. */
export function buildPodcastFeed(show: PodcastShow, episodes: PodcastEpisode[]): string {
  const author = show.hosts || SITE_NAME;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    tag("title", show.title),
    tag("link", `${SITE_URL}/podcasts/${show.slug}`),
    `<atom:link href="${feedUrl(show)}" rel="self" type="application/rss+xml"/>`,
    tag("language", show.language),
    tag("description", show.description),
    tag("copyright", SITE_NAME),
    tag("itunes:author", author),
    imageTag(show.coverImageUrl),
    categoryTag(show.category),
    tag("itunes:explicit", String(show.isExplicit)),
    tag("itunes:type", "episodic"),
    show.ownerEmail
      ? `<itunes:owner>${tag("itunes:name", SITE_NAME)}${tag("itunes:email", show.ownerEmail)}</itunes:owner>`
      : "",
    ...episodes.map((episode) => itemXml(show, episode)),
    "</channel>",
    "</rss>",
  ]
    .filter(Boolean)
    .join("\n");
}
