import type { Deal } from "./types";

export type Collection = "all" | "cyber-monday";

export function cyberMonday(now: number) {
  const year = new Date(now).getUTCFullYear();
  const novemberFirst = new Date(Date.UTC(year, 10, 1)).getUTCDay();
  const thanksgiving = 1 + ((4 - novemberFirst + 7) % 7) + 21;
  const start = Date.UTC(year, 10, thanksgiving + 4);
  // Keep the collection open through Monday night in the mainland US.
  const end = start + 32 * 3600_000;
  return {
    active: now >= start && now < end,
    label: new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(start),
  };
}

// Expired campaign links must keep working as normal browsing links.
export function activeCollection(
  collection: Collection,
  now: number,
): Collection {
  return collection === "cyber-monday" && !cyberMonday(now).active
    ? "all"
    : collection;
}

export function cyberMondayDeals(deals: Deal[], now: number): Deal[] {
  if (!cyberMonday(now).active) return [];
  return deals.filter((deal) => {
    const published = Date.parse(deal.publishedAt);
    const expires = deal.expiresAt ? Date.parse(deal.expiresAt) : Infinity;
    return (
      published <= now &&
      published >= now - 72 * 3600_000 &&
      expires > now &&
      /\bcyber[\s-]*(?:monday|montag)\b/i.test(
        `${deal.title} ${deal.description}`,
      )
    );
  });
}
