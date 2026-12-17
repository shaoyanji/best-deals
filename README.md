# best-deals

A small, responsive deal-discovery app built with Next.js, Vercel and Supabase. It reads public RSS feeds from Slickdeals, HotUKDeals, DealNews, Schnäppchenfuchs and DealDoktor. It does not claim to cover every deal or independently verify discounts.

## Local development

Use Node.js 24 (`nvm use`), then:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

The app works without credentials using a process-local feed cache. To persist the cache across serverless instances, create a **separate** Supabase project, apply `supabase/migrations/202611250001_feed_cache.sql`, and set `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. The key must be a server-side secret or legacy service-role key, never a publishable/anonymous key. No existing project or user data is needed.

## Checks

```sh
npm test
npm run typecheck
npm run build
```

## Deploy to Vercel

Import this GitHub repository, select Next.js, use Node.js 24, and add the two environment variables above to production and preview. Vercel runs `npm run build` automatically. No paid services or cron jobs are required. Requests reuse a healthy, nonempty cache for 15 minutes. If any source fails or the cache is empty, requests can retry after one minute. The last successful update time is preserved when no source returns usable listings; a partial refresh with usable listings does advance it. Supabase also stores the attempt time. Concurrent requests in one instance share one refresh. Across instances, occasional concurrent refreshes are harmless last-write-wins updates.

## Product behavior

- During the Cyber Monday campaign, the homepage defaults to the Cyber Monday collection only when opened without a query string. Use `?collection=cyber-monday` to open or share the collection explicitly. It includes only recent, unexpired listings whose source title or description explicitly mentions Cyber Monday (or Cyber Montag), not inferred discounts. The dated campaign ends after Monday night in the mainland US; all deals and saved finds remain available, and normal homepage browsing resumes automatically.
- Search titles, merchants, categories and sources; filter by category and US, UK or Germany. German listings that explicitly mention store availability may be marked “In store”; check the original listing for participating locations.
- Sort by newest or explicit listed percentage discount. Price sorting is offered only when one region is selected, and is disabled if none of the matching listings has a structured price.
- Bookmark full deal records in this browser's local storage. If the app can't save or remove a bookmark using `localStorage`, changes are kept in memory for the rest of the visit and are lost on reload. There is no account, cross-device sync, or tracking.
- Open a detail dialog or follow the original source listing, which contains retailer links and deal conditions.
- On feed refresh, exclude listings older than 72 hours and listings past their structured expiration time, when provided. Feed listings may still sell out or expire without an RSS update.
- Refresh sources in parallel with timeouts. If a source fails, retain its still-recent, unexpired cached listings and show a warning when browsing the feed. Never substitute fabricated offers.
- Render source content as plain text. HTTPS-only external links and images; no source HTML is injected.
- Supabase stores only the shared feed cache. Row-level security and revoked client grants keep the table server-only. Keys never enter the browser bundle.

## Price and source limitations

RSS is a discovery feed, not a retailer inventory API. Numeric prices come only from dedicated structured feed fields (HotUKDeals and DealNews), may be conditional, and are not checkout quotes. Slickdeals and the German feeds provide no structured price, so their cards say “See offer” rather than guessing from prose that mixes discounts, shipping and prices. Currencies are not converted. Percentage badges are only shown when explicitly stated; “up to” is preserved. All source names and original links remain attached. Some source sites use affiliate links; this app adds no affiliate IDs. Saved records may outlive an offer and are labeled accordingly.

The German sources are the [Schnäppchenfuchs feed](https://schnaeppchenfuchs.com/rss), the [DealDoktor editorial feed](https://www.dealdoktor.de/feed/) and the [DealDoktor community feed](https://www.dealdoktor.de/user-deals/feed/). idealo is not included because a public, accessible offer feed was not found.
