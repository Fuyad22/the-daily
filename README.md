# The Daily Akhber

A production-quality newspaper platform: article CMS, public reader site, podcasts, Stripe subscriptions/paywall, and moderated comments.

The publication name lives in one place: `SITE_NAME` in `src/lib/site.ts`.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript
- Tailwind v4 (CSS-first config, see `src/app/globals.css`)
- Postgres via Drizzle ORM
- Better Auth for accounts/roles
- Stripe for subscriptions
- Tiptap for article authoring
- Vercel Blob for images, Resend for email, Upstash for rate limiting

## Getting started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

See `AGENTS.md` before writing routing/auth code — this Next.js version has breaking changes from older conventions (e.g. `proxy.ts` replacing `middleware.ts`).

## Podcasts

Editors create shows and episodes under Studio > Podcasts. An episode plays from a link to an MP3 or M4A file, a YouTube video, or both; the files themselves are hosted elsewhere.

Each show has a feed at `/podcasts/<show>/feed.xml` for Apple Podcasts and Spotify. Those apps remember the feed address and each episode's id, so a show or episode keeps its address after it is first published, even when the title changes.

## Status

Early scaffold. Database, auth, CMS, public site, subscriptions, and comments are being built in phases — see the project plan for the full build order.
