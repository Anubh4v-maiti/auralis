# Auralis

A dark, vibrant music player for the web. Search the YouTube music catalogue, save what you love, build playlists, upload your own tracks, and listen in a player that feels alive.

Built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Zustand** and **Supabase**.

---

## Features

- **Accounts** — email + password + username sign-up, login, logout (Supabase Auth).
- **Search** — `/api/search` proxies the YouTube Data API v3 (`videoCategoryId=10`, music only) so the API key never reaches the browser. Results are cached in memory for 5 minutes to protect quota.
- **Player** — fixed bottom bar with album art, title, artist, play/pause, next/previous, seekable progress, shuffle, and repeat (off / all / one). A hidden YouTube IFrame player handles YouTube audio; an `<audio>` element handles uploads.
- **Liked songs** — one tap on the heart writes to `liked_tracks`; the Library lists everything, newest first.
- **Playlists** — create, rename, delete, add tracks, remove tracks, play in order.
- **Profile** — username editing, avatar upload (public `avatars` bucket), liked-song and playlist counts.
- **Uploads** — MP3/M4A/WAV/OGG up to 50 MB, stored in a private per-user folder and played via short-lived signed URLs.
- **Protected routes** — `/library`, `/playlists` and `/profile` verify the session on the server (`RequireAuth`) and redirect to `/login?next=…`; playlist pages are additionally scoped by RLS.
- **Design** — an editorial "record shop" look: warm paper, ink-black type, Instrument Serif headlines, vermilion/cobalt/mustard accents, hard offset shadows, a spinning vinyl sleeve, a marquee ticker, tactile hover states, toasts, skeleton loaders and empty states. Sidebar on desktop, floating dock on mobile.

> **Note:** Auralis never downloads, proxies or re-streams YouTube audio. Playback happens inside the official YouTube IFrame player, and search uses the official Data API. Uploaded tracks are the user's own files.

---

## 1. Prerequisites

- Node.js 20.9+ (Node 22 recommended)
- A [Supabase](https://supabase.com) project (free tier is fine)
- A Google Cloud project with **YouTube Data API v3** enabled

---

## 2. Install

```bash
npm install
```

---

## 3. Supabase setup

### 3.1 Create the project

1. Create a new project at [database.new](https://database.new).
2. Wait for provisioning, then open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3.2 Run the schema

Open **SQL Editor → New query**, paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and run it.

It is idempotent and creates:

| Object | Purpose |
| --- | --- |
| `profiles` | username + avatar, 1:1 with `auth.users` |
| `playlists` | user-owned playlists |
| `playlist_tracks` | ordered tracks inside a playlist |
| `liked_tracks` | unique per `(user_id, provider, track_id)` |
| `uploads` | metadata for files in Storage |
| `handle_new_user()` + trigger | creates a profile on sign-up (collision-safe usernames) |
| RLS policies | every table is owner-only; playlist tracks inherit playlist ownership |
| `user-uploads` bucket | **private**, owner-folder policies |
| `avatars` bucket | **public**, owner-folder writes (no list policy — public URLs only) |

### 3.3 Auth URLs

In **Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000` for local development (switch to your production URL after deploying).
- **Redirect URLs**: add
  - `http://localhost:3000/**`
  - `https://your-site.netlify.app/**` (and/or `https://your-app.vercel.app/**`)

If you leave email confirmation enabled, sign-up shows a "check your inbox" message and the account can log in after confirming. For quick local testing you can disable **Authentication → Providers → Email → Confirm email**.

---

## 4. YouTube Data API key

1. Open [Google Cloud Console](https://console.cloud.google.com/) → create/select a project.
2. **APIs & Services → Library → YouTube Data API v3 → Enable**.
3. **APIs & Services → Credentials → Create credentials → API key**.
4. Restrict the key: **API restrictions → YouTube Data API v3**. (Optionally add server IP restrictions.)
5. Copy the key into `YOUTUBE_API_KEY` — it is only read in `app/api/search/route.ts`, never exposed to the client.

Each search costs 100 quota units; the default daily quota is 10,000 units (≈100 searches/day). The built-in 5-minute cache keeps repeat queries free.

---

## 5. Environment variables

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
YOUTUBE_API_KEY=your-youtube-data-api-key
```

Restart the dev server after changing env vars.

---

## 6. Run locally

```bash
npm run dev
```

Open <http://localhost:3000>. You should see the Discover page. If Supabase keys are missing, an amber notice explains what to add instead of failing silently.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build (webpack — see note below) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

> **Build note:** `npm run build` uses `next build --webpack`. Next 16's Turbopack
> output cannot be bundled by Netlify's edge runtime (it mangles the middleware
> chunks), while a webpack build is fully supported. Dev still runs Turbopack.
> Tailwind is compiled by `@tailwindcss/postcss` for webpack builds and
> `@tailwindcss/turbopack` for dev.

---

## 7. Project structure

```
app/
  layout.tsx                  Providers, background, chrome, player
  page.tsx                    Discover (search) — renders SearchClient
  login/page.tsx              Auth screen
  library/page.tsx            Liked songs + uploads (protected)
  playlists/page.tsx          Playlist grid (protected)
  playlists/[id]/page.tsx     Playlist detail (protected)
  profile/page.tsx            Server-rendered profile stats + editor
  api/search/route.ts         YouTube proxy (key stays server-side)
components/
  PlayerBar.tsx               Fixed player (YouTube IFrame + <audio>)
  TrackCard.tsx               Animated search result card
  TrackRow.tsx                List row with like / add / remove
  Sidebar.tsx / BottomNav.tsx Responsive navigation
  ProgressBar.tsx             Pointer + keyboard seek bar
  UploadButton.tsx            Storage uploads with validation
  AuthGuard.tsx               Client-side protection for private pages
  AuthProvider.tsx            Session + profile context
  LikesProvider.tsx           Optimistic like state
  AddToPlaylistButton.tsx     Playlist picker modal
  ...
store/player.ts               Zustand queue/shuffle/repeat state
lib/supabase/client.ts        Browser client (@supabase/ssr)
lib/supabase/server.ts        Server client (cookies)
lib/supabase/storage.ts       Signed URLs for private uploads
components/RequireAuth.tsx    Server-side route protection
supabase/schema.sql           Tables, RLS, triggers, buckets, storage policies
```

### Route protection

Private pages call `RequireAuth`, a Server Component that reads the session
cookie and redirects to `/login?next=…` when there is no user. `AuthGuard`
adds a client-side re-check for sessions that expire while the tab is open.

This is equivalent to middleware protection and works on every host —
including the Netlify CLI on Windows, whose edge bundler cannot process
Next 16's compiled proxy. If you deploy through Git/Vercel (Linux builds) and
prefer middleware, add a `proxy.ts` that refreshes the session with
`createServerClient` and redirects unauthenticated requests; Next 16 renamed
the `middleware.ts` convention to `proxy.ts` and rejects having both files.

---

## 8. Deploy to Netlify (recommended)

### This project's live deployment

| | |
| --- | --- |
| Site | <https://auralis-146.netlify.app> |
| Netlify site ID | `60862f45-eecf-408e-bcc6-52b4a83e413c` |
| Supabase project | `frgzgfrmzsvrjmdslxro` (eu-west-1) |
| Local env | `.env.local` (gitignored) |

**YouTube search is live.** Google Cloud project `My Project 4103`
(`regal-creek-519116-m5`) has **YouTube Data API v3** enabled, and a key named
`Auralis` (restricted to that API) is stored as `YOUTUBE_API_KEY` in Netlify
and locally in `.env.local`. Search results are filtered to embeddable,
syndicated music videos (`videoCategoryId=10`).

To rotate the key later: create a new key in Google Cloud → **Credentials**,
then run
`npx netlify-cli env:set YOUTUBE_API_KEY "AIza…" --site 60862f45-eecf-408e-bcc6-52b4a83e413c`
and redeploy (`npx netlify-cli deploy --build --prod --site 60862f45-eecf-408e-bcc6-52b4a83e413c`).

Email confirmation is currently **disabled** in Supabase Auth so new accounts
can sign in immediately (the built-in email sender is rate limited). Re-enable
it under **Authentication → Sign In / Providers → User Signups → Confirm
email** once you configure custom SMTP.


The included [`netlify.toml`](netlify.toml) configures the Next.js runtime plugin.

### Option A — Git (recommended)

1. Push this folder to GitHub/GitLab.
2. Netlify → **Add new site → Import an existing project** → pick the repo.
3. Build command `npm run build`, publish directory `.next` (pre-filled by `netlify.toml`).
4. **Site configuration → Environment variables** → add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `YOUTUBE_API_KEY`
5. Deploy. Netlify auto-installs `@netlify/plugin-nextjs`, which supports App Router and route handlers.
6. If the build fails while bundling edge functions on **Windows**, deploy from Git (Netlify builds on Linux) or from WSL. The app itself has no middleware, so there is no edge function to bundle.
6. Copy the site URL (e.g. `https://auralis.netlify.app`) and add it in Supabase **Authentication → URL Configuration** (Site URL + `https://auralis.netlify.app/**`).

### Option B — Netlify CLI

```bash
npm install -g netlify-cli
netlify login
netlify init          # create/link a site
netlify env:set NEXT_PUBLIC_SUPABASE_URL "https://xxx.supabase.co"
netlify env:set NEXT_PUBLIC_SUPABASE_ANON_KEY "eyJ..."
netlify env:set YOUTUBE_API_KEY "AIza..."
netlify deploy --build --prod
```

---

## 9. Deploy to Vercel

1. Push the repo to GitHub.
2. Vercel → **Add New → Project** → import the repo (framework auto-detected).
3. Add the same three environment variables for Production/Preview/Development.
4. Deploy.
5. Add `https://your-app.vercel.app` to Supabase **Site URL** and **Redirect URLs**.

---

## 10. Post-deploy checklist

- [ ] Open the site; the Discover page renders with animated blobs.
- [ ] Search returns results (if not, check `YOUTUBE_API_KEY` and quota).
- [ ] Sign up → profile row appears in `profiles` (check the trigger).
- [ ] Like a track → row appears in `liked_tracks`; Library shows it.
- [ ] Create a playlist → open it → add tracks from search → play in order.
- [ ] Upload an MP3 → it appears under **Your uploads** and plays in the bar.
- [ ] Upload an avatar on Profile.
- [ ] Visit `/library` while logged out → redirected to `/login?next=/library`.
- [ ] `npm run build` and `npm run lint` pass.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Amber "Supabase is not configured" banner | `.env.local` missing/incorrect — restart `npm run dev`. |
| Search returns "YOUTUBE_API_KEY is not set" | Add the key server-side and restart. |
| Search returns quota error | Daily quota exhausted; wait or raise quota in Google Cloud. |
| "This YouTube track can't be embedded" | The uploader disabled embedding; pick another result. |
| Sign-up succeeds but no profile | Re-run `schema.sql`; ensure the trigger exists on `auth.users`. |
| Uploads won't play | Bucket must be private and RLS policies present; signed URLs expire after 6h. |
| 401/redirect loop after deploy | Add the deployed domain to Supabase redirect URLs and set the Site URL. |
