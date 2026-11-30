import test from "node:test";
import assert from "node:assert/strict";
import {
  activeCollection,
  cyberMonday,
  cyberMondayDeals,
} from "../lib/cyber-monday";
import { readBrowseState, writeBrowseState } from "../lib/browse-state";
import { filterDeals } from "../lib/filters";
import type { Deal } from "../lib/types";

const now = Date.parse("2026-11-30T08:00:00Z");
const deal: Deal = {
  id: "monday",
  title: "Cyber Monday headphones",
  description: "Check coupon and membership conditions at the source.",
  url: "https://example.com/offer",
  image: null,
  source: "DealNews",
  merchant: "Example",
  region: "US",
  currency: "USD",
  price: null,
  discount: null,
  upTo: false,
  category: "Tech",
  publishedAt: "2026-11-30T07:00:00Z",
  expiresAt: null,
};

test("Cyber Monday activates on the correct calendar date and ends after US Monday", () => {
  assert.equal(cyberMonday(Date.parse("2026-11-29T23:59:59Z")).active, false);
  assert.deepEqual(cyberMonday(now), { active: true, label: "November 30" });
  assert.equal(cyberMonday(Date.parse("2026-12-01T07:59:59Z")).active, true);
  assert.equal(cyberMonday(Date.parse("2026-12-01T08:00:00Z")).active, false);
  assert.deepEqual(cyberMonday(Date.parse("2024-12-02T12:00:00Z")), {
    active: true,
    label: "December 2",
  });
});

test("collection includes explicit English and German campaigns without guessing prices", () => {
  const offers = [
    deal,
    { ...deal, id: "german", title: "Cyber-Montag Kopfhörer" },
    {
      ...deal,
      id: "description",
      title: "Headphones",
      description: "CyberMonday price with code",
    },
    { ...deal, id: "ordinary", title: "50% off headphones" },
    { ...deal, id: "brand", title: "CyberPower PC Black Friday sale" },
  ];
  assert.deepEqual(
    cyberMondayDeals(offers, now).map((d) => d.id),
    ["monday", "german", "description"],
  );
  assert.equal(cyberMondayDeals(offers, now)[0].price, null);
});

test("open and reloaded campaign links return to all deals after Monday", () => {
  const state = readBrowseState(
    "?collection=cyber-monday&region=UK&q=headphones",
  );
  assert.equal(activeCollection(state.collection, now), "cyber-monday");
  assert.equal(activeCollection("all", now), "all");
  const ended = Date.parse("2026-12-01T08:00:00Z");
  const collection = activeCollection(state.collection, ended);
  assert.equal(collection, "all");
  assert.equal(activeCollection("all", ended), "all");
  const restored = readBrowseState(
    writeBrowseState("", { ...state, collection }),
  );
  assert.deepEqual(restored, { ...state, collection: "all" });
});

test("a repeated Schnäppchenfuchs cross-promotion does not qualify unrelated cached offers", () => {
  const promo =
    "🖤 Cyber Monday Angebote 2026 » Die besten Deals & Sales im Preischeck🦊 Verpasst nie wieder einen Preisfehler!";
  const unrelated = [
    {
      ...deal,
      id: "bonsai",
      source: "Schnäppchenfuchs" as const,
      title: "LEGO Botanicals Japanischer Roter Ahorn Bonsai-Baum für 32€",
      description: `LEGO 10348 für 31,92€ inkl. Prime-Versand.${promo}Einschätzung: Ein echter Blickfang.`,
    },
    {
      ...deal,
      id: "headset",
      source: "Schnäppchenfuchs" as const,
      title: "Kingston HyperX Cloud II für 50€ – Gaming-Headset",
      description: `Ein sehr beliebtes Gaming Headset.${promo}Einschätzung: Hoher Tragekomfort.`,
    },
  ];
  assert.deepEqual(cyberMondayDeals(unrelated, now), []);
  // Ordinary browsing retains both offers; only campaign membership changes.
  assert.equal(
    filterDeals(unrelated, "", "All finds", "all", "recent").length,
    2,
  );
  assert.deepEqual(
    cyberMondayDeals(
      [
        { ...unrelated[0], id: "title", title: "Cyber Montag LEGO Angebote" },
        {
          ...unrelated[1],
          id: "body",
          description: `${promo}Dieses Headset gibt es zum Cyber Monday mit Gutschein.`,
        },
      ],
      now,
    ).map((d) => d.id),
    ["title", "body"],
  );
});

test("old, future-dated and newly expired offers never enter the collection", () => {
  assert.deepEqual(
    cyberMondayDeals(
      [
        { ...deal, publishedAt: "2026-11-27T07:59:59Z" },
        { ...deal, publishedAt: "2026-11-30T08:00:01Z" },
        { ...deal, expiresAt: "2026-11-30T08:00:00Z" },
        { ...deal, publishedAt: "invalid" },
      ],
      now,
    ),
    [],
  );
  assert.deepEqual(
    cyberMondayDeals([deal], Date.parse("2026-12-01T08:00:00Z")),
    [],
  );
});

test("collection still supports single-region searches and price ordering", () => {
  const uk = {
    ...deal,
    id: "uk",
    region: "UK" as const,
    currency: "GBP" as const,
    price: 19,
  };
  assert.deepEqual(
    filterDeals(
      cyberMondayDeals([deal, uk], now),
      "headphones",
      "Tech",
      "UK",
      "price",
    ),
    [uk],
  );
});
