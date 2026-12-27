# Boilà

The Pints of Nice Android app (v1.1.4) rebuilt on Astro + Convex, as Boilà in Marseille.

Plain React and CSS in one client-only Astro page; no React Native.

- `src/web/app/`: the screens, as file routes (`(group)` folders, `[param]` files, `_layout`
  files), read by the router. The router keeps expo-router's names (`router.push`,
  `<Link>`, `<Stack>`, `useLocalSearchParams`): import them from `src/web/router.ts`, which
  re-exports `routing.ts` (route tree, address store, hooks) and `RouterViews.tsx` (components).
- `src/web/ui/`: shared components (buttons, fields, rows, sheets, forms, the beer glass...).
- `src/web/styles/app.css`: the whole look: tokens, the shell (bottom bar on phones, a rail
  from 700px, a labelled sidebar from 1100px), lists, forms, pages.
- `src/shared/`: data hooks (`api/`), strings, constants and helpers, imported as `@/…`. The
  hooks keep the Android app's names, cache keys and return shapes but call Convex.
- Form state that must survive a trip to a picker screen lives in the query cache
  (`["selected", …]` keys, or `useDraft` in `src/web/ui/draft.ts`).
- `convex/`: the backend. `seed.ts` fills an empty deployment (`npx convex run seed:all`).

## Run

    npm run dev:convex      # backend
    npx astro dev --port 4341   # app; email links point at 4341 (the backend's SITE_URL)

Smoke test (backend and app running): `npm run smoke` drives headless Chrome through every screen
and fails on a crash, a blank or not-found screen, or a browser error. Install its driver once:
`npm install --prefix .claude/skills/run-boila`.

Pages: every screen has its own Astro page in `src/pages`, which serves it when it's opened directly (a
link, a refresh, offline) with its title and placeholder. Each one is a frame (`src/layouts/AppPage.astro`)
around the whole app, so from there moving between screens happens in place: nothing reloads, and the menu
stays put. An address with a part that varies (`/drinks/12`) is served by one built page
(`src/pages/drinks/[id]`). `src/web/pages.mjs` lists them for the dev server, the service worker and
`dist/_redirects` (Cloudflare Pages). What a flow must keep through a refresh (the place picked, a form
half filled) is in `src/web/carry.ts`.

## Offline

The app opens with no signal: a service worker (`public/sw.js`, filled in by `astro.config.mjs`) keeps its pages, code and
fonts on the phone, and every screen shows the last data it loaded, with a line saying how old it is. Drinks logged
offline are sent once there's signal. A place or drink never opened on the phone says it isn't saved. Signing out clears
it all. Rules for new code are in `AGENTS.md`.

## Email

Sign-up, password reset and sign-in links are emailed through Resend. On a local backend,
`npx convex env set DEV_EMAIL_INBOX 1` keeps them in the `devEmails` table instead; read the
newest with `npx convex run devEmail:latest`. Never set it on a real deployment.

## Changed from the Android app

- Email codes became links (Convex Auth), so "Forgot password" emails a reset link.
- Weather is Open-Meteo and address lookup is OpenStreetMap: no API keys.
- Sign-up no longer downloads every user's email; it reports a taken email itself.
- No push notifications, Google sign-in or venue maps (the app had none on the venue page).

## Writing conventions

- **Live reload:** a `.tsx` file exports only React components (capitalised functions,
  class components). Hooks, constants and helpers go in a sibling `.ts` file
  (`visitDraft.ts` next to `VisitForm.tsx`); otherwise Fast Refresh can't hot-swap the file and
  re-runs everything that imports it. Module state that must survive a hot update (the
  router's address store, the router and auth contexts) lives on `globalThis`.

- **Capitals:** the thing a page is about is set in capitals (a place, drink or person on its own page, the Calendar month and its totals), as in the Android app. The same names inside lists, rows and sentences stay in normal case.
- **Amounts:** `500 ml` (lowercase, with a space), `2,5 unités` / `2.5 units` in the reader's locale. Use `ml()` and `units()` from `src/web/ui/i18n.ts`.
- **Language:** every string the web screens add goes through `t("English text")` in `src/web/ui/i18n.ts`, with its French in the `FR` table. The Android app's own strings stay in `src/shared/constants/strings`.
- Every `t("…")` text needs a French entry in `src/web/ui/i18n.ts`. `npm run check:i18n` lists any that are missing (it also runs before `npm run build`). Screen titles in the layouts are translated by the router, so they need entries too.
- Numbers go through `nf()`, strengths through `abv()` ("5,5 %"), amounts through `ml()` / `units()`, which keep the number and its unit on one line. French strings use a narrow no-break space before `? ! ; :`.
- Colours come from the tokens in `:root` (`--surface` for cards, `--solid` for dark fills, `--white` only for marks on dark fills); the dark theme overrides them, so don't hard-code light greys.
