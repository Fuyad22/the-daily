import type { ReactNode } from "react";
import { PodcastPlayer } from "@/components/podcasts/player";
import { BreakingNewsBanner } from "@/components/site/breaking-news-banner";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <PodcastPlayer>
      <BreakingNewsBanner />
      <SiteHeader />
      {children}
      <SiteFooter />
    </PodcastPlayer>
  );
}
