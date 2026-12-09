# greecetoursguide.com (Astro, Cloudflare Worker, GetYourGuide affiliate)

## MISSION (user 2026-12-09)
- Astro affiliate site selling GetYourGuide (GYG) gigs, like mygreecetours.org, but the affiliate partner id is the SAME as https://www.welcome-greece.gr/ : `7H3C4QG` (in `.env` as `PUBLIC_GYG_PARTNER_ID`, never hard-coded elsewhere).
- Method: Koray topical authority, meet or beat (SERP top 10 per keyword, length x multiplier, Koray score).
- Scope: the **top 100 GYG gigs in Greece by income**, one page per gig, grouped under area (hub) pages.
- Income = price x BOOKED YESTERDAY (fresh badge sweep), never reviews x price. Sweep tool to adapt: mygreecetours `tools\daily-top40.ps1`.

## STACK
- Same build as `..\Thailand-LandOfSmiles.com` (reference): content in `src/content/pages/*.md`, `[...slug].astro`, hubs = `<destination>-tours`, `src/data/topical-map.json` = destinations + nodes (link guard).
- Deploy: `npm run deploy` (build + all gates + `wrangler deploy`). Custom domains in `wrangler.jsonc` (zone must be on the Cloudflare account, no old @/www A records).
- `src/pages/index.astro` is a noindex PLACEHOLDER: delete it when `src/content/pages/index.md` (real homepage) is built.
- No analytics tag yet (`PUBLIC_GTM_ID` empty). No email in `contact` (empty = no email line anywhere).

## BUILD GATES (no bypass)
- GYG widgets: one per 400 words (`src/plugins/rehype-gyg.mjs`), first = 4-gig grid after paragraph 1, 4 distinct on-topic ids per grid, no id twice on a page, probe every id first.
- Keyword density 1% to 4% (`tools/check-density.mjs`), homepage link under paragraph 2 with anchor `Greece Tours` / `Tours in Greece` (`tools/check-home-link.mjs`), 10 internal page links + 3 inbound (`tools/check-internal-links.mjs`, registry `tools/il-registry.json`), breadcrumbs on every page (`tools/check-breadcrumbs.mjs`).

## HARD: NEVER STALL (user 2026-12-09, "7 minutes passed why you are stalling? ... never stall again rule it")
- Never end a turn on a `RUNNING` line while a background job (SERP batch, probe, writers, deploy) is pending. Keep the turn alive: wait in the FOREGROUND (Bash `until` loop on the output file with a max-iteration cap that also matches failure lines, or the command itself with a 600 s timeout), print an `hh:mm:ss` status tick, and deliver the result in the same turn.
- "next N" = pull the N next list gigs' SERPs with `tools/serp/serp-batch.ps1` (one call, `-Command "& .\tools\serp\serp-batch.ps1 -Kw 'a','b','c'"`), print `serp/_reply.md` verbatim, ask `Length for each?`, then STOP. The build starts only on the user's length.
- A pull that hangs past 5 min or returns empty rows = a route problem: re-run alone or measure rows directly (`tools/serp/koray-comp.ps1 -Tag <tag>`), never ask the user.

## AGENTS
- Only writer agents use subagent_type "writer" (Sonnet, medium effort). Research, SERP, lookup, media, check and publish agents pass NO model (Haiku). Never opus. Claude only, no Manus, no outside writer API.
