# AGENTS.md

Guidance for coding agents working in this repo. Read this before making changes.

## What this is

The website for the Henry M. Jackson High School Key Club chapter (https://www.jhskeyclub.org).
It is both a public-facing club site (about, committees, events, DCON, hours lookup) and an
admin dashboard for officers/leaders (invites, event logging, calendar, ranks).

## Stack

- **SvelteKit 2 + Svelte 5** (runes). `experimental.remoteFunctions` and `compilerOptions.experimental.async` are on.
- **adapter-vercel** with `strict: true`, `fallback: "index.html"`, `runtime: "nodejs24.x"`.
- **Tailwind CSS v4** via `@tailwindcss/vite` (no `tailwind.config.js`; theme lives in `src/app.css`).
- **shadcn-svelte** (style `nova`, neutral base, lucide icons). UI primitives live in `src/lib/components/ui/`.
- **Supabase**: Postgres + Auth (`@supabase/ssr` for the request-scoped client).
- **googleapis**: Google Sheets, Calendar, and Docs (attendance documents).
- **valibot** for all input validation. **pino** for logging. **gsap** for scroll reveal. **moment-timezone** for dates.

## Commands

```sh
npm run dev        # vite dev on port 3000, host 0.0.0.0
npm run build      # vite build
npm run preview    # vite preview
npm run prepare    # svelte-kit sync
```

There is **no test runner and no linter configured**. Verify changes by running `npm run build`
and, for type errors, `npx svelte-check`. Prettier + prettier-plugin-svelte are configured in
`.prettierrc`; there is no `format` script, so run `npx prettier --write <files>` explicitly.

## Layout

```
src/
  app.css                    Tailwind theme + shadcn tokens
  app.d.ts                   App.Locals (supabase, profile)
  hooks.server.ts            creates the per-request Supabase client, resolves locals.profile
  lib/
    responses.ts             Result<T>, ok(), fail(), toResponse()  <- read this first
    logger.ts                pino logger
    google.ts                Calendar/Docs/Sheets clients (service account)
    sheetsConfig.ts          spreadsheet ranges + column meanings (year-scoped names)
    reveal.ts                use:reveal Svelte action (gsap ScrollTrigger)
    db/schema.ts             GENERATED Supabase types - do not hand-edit
    db/admin.ts              supabaseAdmin (service role; server-only)
    db/postgres.ts           postgres.js client for raw SQL
    auth/                    Profile/Role types, getProfile, Tools registry
    events/                  attendance doc parsing, meetings, datetime helpers
    members/                 member types, tokenizeName
    components/              EventCard, MeetingCard, ImageHeader, ui/ (shadcn)
  routes/
    api/{members,events}/sync/+server.ts   secret-guarded sync endpoints
    admin/                   dashboard (guarded), calendar, events, invites, ranks
    *.remote.ts              remote functions (form/query from $app/server)
static/                      images and fonts, served as-is
supabase/.temp/              CLI link state only; there are no migrations in this repo
```

## Conventions that matter

### Errors: the `Result` type, not exceptions

Every server-side function returns `Result<T>` from `$lib/responses`:

```ts
import { ok, fail, toResponse, type Result } from "$lib/responses";

async function doThing(): Promise<Result<Data>> {
  if (bad) return fail("Human readable message", error); // second arg is logged, not returned
  return ok(data);
}
```

- `fail(error, cause?)` logs via pino when a cause is given. Use it.
- Remote functions return the `Result` directly; the client unwraps it.
- `+server.ts` API routes must return `toResponse(result, status)`.
- Don't return raw `Response` objects or throw for expected failures. `redirect()` from
  `@sveltejs/kit` is the one legitimate throw.

### Remote functions instead of API routes

Client-to-server calls go through `*.remote.ts` files using `form()` / `query()` from
`$app/server`, validated with valibot. Pages consume them via `foo.enhance(...)` and
`foo.fields.x.as("text")`. Add a new one next to the route that uses it.

### Two Supabase clients

| Client | Import | Use for |
| --- | --- | --- |
| `supabaseAdmin` | `$lib/db/admin` | PostgREST queries/inserts/upserts in remote functions and API routes (bypasses RLS) |
| `supabase` (postgres.js) | `$lib/db/postgres` | raw tagged-template SQL, e.g. range filters in `events.remote.ts` |
| `event.locals.supabase` | request locals | anything that must act as the signed-in user (`auth.*`) |

`supabaseAdmin` uses the secret key and bypasses RLS, so it must never be imported into
`+page.svelte` or any client module.

### Auth and roles

- `hooks.server.ts` builds a request-scoped Supabase client and, if the auth cookie is present,
  loads `locals.profile` from the `profiles` table.
- Roles come from the `role` enum: `member | leader | officer`.
- `src/routes/admin/+layout.server.ts` redirects unauthenticated users to `/signin` and
  redirects users away from tools their role can't use.
- The admin nav and role rules both come from `Tools` in `src/lib/auth/tools.ts`. **Adding an
  admin page means adding an entry there**, otherwise it won't appear in the sidebar and won't
  be role-checked.

### Database types

`src/lib/db/schema.ts` is generated from the live Supabase project. Supabase is the source of
truth for schema. After any schema change, regenerate:

```sh
npx supabase gen types typescript --linked > ./src/lib/db/schema.ts
```

Never hand-edit it, and derive row types from it (`Database["public"]["Tables"]["x"]["Row"]`)
rather than redeclaring shapes. Current tables: `calendar_events`, `member_tokens`, `members`,
`pending_invites`, `profiles`, `spreadsheet_events`. One RPC: `match_all_tokens(tokens)`,
used by name-token lookup (mirrored client-side by `matchesAllTokens`).

### Sync endpoints

`GET /api/members/sync` and `GET /api/events/sync` take `?secret=SYNC_SECRET` and are triggered
daily by `.github/workflows/main.yml` (GitHub Actions cron, `SYNC_SECRET` repo secret). They
pull from Google Sheets/Calendar into Supabase. Note the README still describes these as public
and unauthenticated — the code does check the secret. Treat the secret check as the contract.

## Environment

Imported with SvelteKit's static env modules, so all of these must exist at build time:

- `$env/static/public`: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `PUBLIC_CALENDAR_SRC`
- `$env/static/private`: `SUPABASE_SECRET_KEY`, `SUPABASE_DIRECT_STRING`, `SYNC_SECRET`,
  `CALENDAR_ID`, `SPREADSHEET_ID`, `OFFICERS`, `GOOGLE_KEY_BASE64`

`.env` and `google_key.json` are gitignored and hold real secrets. Never print their contents,
commit them, or copy them into examples. `GOOGLE_KEY_BASE64` is the base64 of `google_key.json`
(see the README for rotation steps).

## Gotchas

- **Sheet names are school-year scoped** (`"2026-2027 Members"`, etc.) in `src/lib/sheetsConfig.ts`.
  They need bumping every year or sync breaks. Column order there is the contract with the
  spreadsheet; document any change.
- Timezone is hardcoded to `America/Los_Angeles` in calendar code.
- `static/` is full of multi-MB images committed directly; there is no image optimization step.
  Prefer `.webp` for new assets and don't add more large originals.
- `src/routes/districtproject/` is a stub; the README to-do still lists it.
- `.vercel/` and `.svelte-kit/` are build output, gitignored. Don't read conclusions from them.

## Git and deploy

- `master` is production: Vercel auto-deploys on merge. Work on a branch (`dev2` is the
  long-lived one) and open a PR into `master`.
- Keep commits scoped; the history is mostly small content/data tweaks, not large refactors.
