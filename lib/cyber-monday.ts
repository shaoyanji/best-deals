import type { Deal } from "./types";

export type Collection = "all" | "cyber-monday";

const campaignMention = /\bcyber[\s-]*(?:monday|montag)\b/i;
// This related-article link is repeated in otherwise unrelated source offers.
// Remove it at selection time too, because cached listings have lost the HTML.
const fuchsCrossPromotion =
  /\bcyber[\s-]*monday\s+angebote\s+\d{4}\s*[»›]\s*die besten deals\s*&\s*sales im preischeck\b/gi;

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
    const description =
      deal.source === "Schnäppchenfuchs"
        ? deal.description.replace(fuchsCrossPromotion, "")
        : deal.description;
    return (
      published <= now &&
      published >= now - 72 * 3600_000 &&
      expires > now &&
      (campaignMention.test(deal.title) || campaignMention.test(description))
    );
  });
}
