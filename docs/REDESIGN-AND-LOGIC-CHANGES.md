# Canvas redesign — what changed, and the logic fixes

## Architecture (kept production-safe)
- The original app is a Vite SPA with a hash router, Supabase auth + edge function (`canvas-api`) and a Cloudflare worker.
  **Hash routes (`/#/workspace`, `/#/signup`…) are unchanged**, so Supabase email/OAuth redirect URLs keep working.
- `src/canvas/*` — the original dashboard/business logic files (admin, AI studio, commerce, plans, chat, drive, transfers…), ported unchanged except where listed below.
- `src/server/worker.js` — the original Cloudflare worker, run unmodified (plus two fixes) inside Next route handlers (`src/server/adapter.ts`):
  `/demo/*`, `/s/*`, `/api/config|status|generate|drive/*`. The same file still deploys to Cloudflare Pages.
- `supabase/` and `src/shared/` — copied verbatim (SQL, edge functions, catalogue, AI model order). **Nothing in the database or edge functions was changed.**
- **Demos untouched.** `public/price-demos/**` is the repo's own `tools/build.mjs` output (flagship motion + versioned assets), and `/demo` gallery + intros come from the original `shared/price-demos.js`. Verified `/demo`, `/demo/1..9`, `/demo/N/site/` all serve.

## Redesign
- New identity: ink + bone surfaces, ultramarine as working colour, citron as the single signal. Bricolage Grotesque / Hanken Grotesk / JetBrains Mono (self-hosted). None of the old green/coral/mint palette, fonts or 3D scenes are used. Only the app mark and the existing media assets are reused.
- Home: pinned scroll-driven 3D story (react-three-fiber): blank sheet → layers explode in depth → camera orbit → collapse into live page + phone → ring of the finished demo sites. Then a 3D horizontal showcase of the nine demos, sticky stacked process cards, AI draft simulation, pointer-tilt pricing cards, scroll-unfolding case study, scrolling closing marquee and a scroll-revealed footer wordmark.
- Inner pages (Work, How, Plans, Sign in/up/Studio, Reset password, 404) rebuilt. Terms/Status/second-step sign-in reuse the original components inside a themed sheet.
- Dashboard + admin: same components and behaviour, re-skinned through a new token layer (light "bone" and dark "ink" modes) and component overrides. Legacy CSS was colour-mapped (luminance-preserving, so contrast is unchanged) and moved into a lower CSS layer.
- Motion respects `prefers-reduced-motion`; no WebGL → static fallback; scene pauses off-screen.

## Logic fixes
1. `client.connect()` raced: concurrent callers each built a Supabase client (duplicate auth listeners / lock contention). Now one shared promise; failures are retried.
2. `App.refresh` changed identity on every project switch, re-subscribing the auth listener and resetting polling. Now stable (latest project read from a ref).
3. Stale responses could overwrite fresh workspace data. Added request sequencing.
4. Auth listener refetched on `INITIAL_SESSION`/`TOKEN_REFRESHED`, causing refresh storms. Now only SIGNED_IN/OUT, USER_UPDATED, PASSWORD_RECOVERY, debounced.
5. Crashes when `profile` was missing (`data.profile.role`) — guarded everywhere in routing and Workspace.
6. Invoice total `amount + domain_amount` concatenated strings (or NaN) for Postgres numerics/null — now numeric.
7. `status.replaceAll` / `toUpperCase` crashed on null statuses — guarded.
8. Billing page crashed (`ProjectPurchase`/`ProjectCredits`) when the user had no project — now conditional.
9. Publish form sent unvalidated slug/domain; now validated, trimmed, lower-cased, `https://` stripped, with clear errors.
10. Draft HTML was re-sanitised (DOMPurify) on every 15 s poll — memoised on the draft.
11. Sign-up with an already-registered email silently showed "check your email"; now detected (empty `identities`).
12. Password reset page did not verify a recovery session or confirm the password; now waits for the recovery exchange, shows an expired-link message and requires a matching confirmation.
13. Friendly messages for common Supabase auth errors.
14. Worker `/api/generate`: malformed or non-object JSON caused a 500 with a parser message; now a 400 ("no credits used").
15. Worker platform detection is now also driven by `CANVAS_PLATFORM=1`, so previews on other hostnames serve `/demo`.
16. Removed the pre-filled admin email on the public Studio login form (it exposed the owner address to every visitor).
17. Demo redirects honour `x-forwarded-host/proto` so `/demo/N/site` → `/demo/N/site/` never points at `localhost`.

## Known follow-ups (not changed — need your decision)
- Auth/RLS, SQL and edge-function code were reviewed only for the paths above; no schema or policy changes were made.
- `/api/drive/callback` still redirects to the hard-coded `https://canvas.tervixa.in/`.
- Razorpay checkout and Supabase flows were not exercised end-to-end (they need live credentials / real accounts).
- Dashboard pages were re-skinned, not re-laid-out; deeper layout redesign of each admin screen is a next step.
