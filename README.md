# The Daily Akhbar

A production-quality newspaper platform: article CMS, public reader site, podcasts, Stripe subscriptions/paywall, and moderated comments.

The publication name lives in one place: `SITE_NAME` in `src/lib/site.ts`.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript
- Tailwind v4 (CSS-first config, see `src/app/globals.css`)
- Postgres via Drizzle ORM
- Better Auth for accounts/roles
- Stripe for subscriptions
- Tiptap for article authoring
- Vercel Blob for photos, which the browser makes smaller before they upload (`src/lib/media/shrink.ts`)
- Resend for email

## Getting started

Copy `.env.example` to `.env.local`, fill in the database and `BETTER_AUTH_SECRET`, then:

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

See `AGENTS.md` before writing routing/auth code — this Next.js version has breaking changes from older conventions (e.g. `proxy.ts` replacing `middleware.ts`).

## Accounts

Everyone signs up the same way, confirms their email address, and starts as a Reader. A Super Admin gives out the other roles under Studio > Users:

| Role | Can do |
| --- | --- |
| Sub Admin | Write articles and podcasts, approve readers' comments, add tags |
| Super Admin | Everything, including publishing and who has which role |

**Approval.** Nothing a Sub Admin writes is published until a Super Admin approves it. They send a draft for approval, and it waits on the Super Admin's dashboard. The Super Admin publishes it, or sends it back with a note. While it waits, and once it is published, its writer can't change it. The rules are in `src/lib/publishing/rules.ts`, for articles and podcasts alike.

**The first Super Admin.** Set `SUPER_ADMIN_EMAIL` to your address, sign up with it and sign in. Or, with access to the database: `npm run promote-admin -- <email>`.

**Two-step sign-in.** Studio opens only for staff who have it: a password, then a code from an authenticator app. Someone who loses their phone uses a backup code. Someone who lost those too asks a Super Admin to reset it. If that is the only Super Admin, run `npm run reset-2fa -- <email>`.

**Where the checks are.** `requireRole` in `src/lib/auth/dal.ts` guards every Studio page and every Server Action. `proxy.ts` only saves signed-out visitors a page load.

**Activity.** Role changes, staff sign-ins, approvals, publishing and failed emails are kept in `activity_log` and shown under Studio > Activity.

## Database

Change the files in `src/db/schema`, then run `npm run db:generate` and commit the new file in `drizzle/`. `npm run db:migrate` applies it. On Vercel that happens before each production build (see `vercel.json`), so a new column must not break the version that is still running: add first, remove in a later release.

## Podcasts

Shows and episodes are made under Studio > Podcasts. An episode plays from a link to an MP3 or M4A file, a YouTube video, or both; the files themselves are hosted elsewhere.

Each show has a feed at `/podcasts/<show>/feed.xml` for Apple Podcasts and Spotify. Those apps remember the feed address and each episode's id, so a show or episode keeps its address after it is first published, even when the title changes.
