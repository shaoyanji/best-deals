"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AlertCircle,
  Bookmark,
  Check,
  ChevronDown,
  Globe2,
  Grid2X2,
  Headphones,
  House,
  Laptop,
  Leaf,
  RefreshCw,
  Search,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
  Gamepad2,
} from "lucide-react";
import {
  categories,
  type Category,
  type Deal,
  type Feed,
  type Region,
} from "@/lib/types";
import { filterDeals, type Sort } from "@/lib/filters";
import {
  readSavedDeals,
  savedAvailability,
  savedDealPrefix,
  savedDealsKey,
  updateSavedDeal,
  type SavedAvailability,
} from "@/lib/saved-deals";
import {
  readBrowseState,
  writeBrowseState,
  type BrowseState,
} from "@/lib/browse-state";
import { refreshFeed } from "@/lib/refresh-feed";
import {
  cyberMonday,
  cyberMondayDeals,
  type Collection,
} from "@/lib/cyber-monday";

const icons = [Grid2X2, Laptop, House, Shirt, Gamepad2, Leaf, ShoppingBag];
const moneyLocales = { US: "en-US", UK: "en-GB", DE: "de-DE" };
const money = (deal: Deal) =>
  deal.price === null
    ? null
    : new Intl.NumberFormat(moneyLocales[deal.region], {
        style: "currency",
        currency: deal.currency,
        maximumFractionDigits: 2,
      }).format(deal.price);
function elapsed(date: string) {
  const minutes = Math.max(
    1,
    Math.round((Date.now() - Date.parse(date)) / 60_000),
  );
  return minutes < 60
    ? `${minutes}m ago`
    : minutes < 1440
      ? `${Math.floor(minutes / 60)}h ago`
      : `${Math.floor(minutes / 1440)}d ago`;
}

function ProductImage({
  deal,
  className = "",
}: {
  deal: Deal;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`product-image ${className}`}>
      {deal.image && !broken ? (
        <Image
          src={deal.image}
          alt=""
          width={300}
          height={300}
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        <ShoppingBag className="fallback-image" aria-hidden="true" />
      )}
    </div>
  );
}

function DealCard({
  deal,
  availability,
  saved,
  toggle,
  open,
}: {
  deal: Deal;
  availability: SavedAvailability;
  saved: boolean;
  toggle: (d: Deal) => void;
  open: (d: Deal) => void;
}) {
  return (
    <article className="deal-card">
      <div className="card-visual">
        <button
          className="image-button"
          aria-label={`Details: ${deal.title}`}
          onClick={() => open(deal)}
        >
          <ProductImage deal={deal} />
        </button>
        <span
          className={`deal-badge ${!availability && deal.discount ? "discount" : ""}`}
        >
          {availability === "expired"
            ? "Expired"
            : availability === "unlisted"
              ? "Not in latest feed"
              : deal.discount
                ? `${deal.upTo ? "Up to " : ""}${deal.discount}% off`
                : deal.category}
        </span>
        <button
          className={`save-button ${saved ? "is-saved" : ""}`}
          onClick={() => toggle(deal)}
          aria-label={`${saved ? "Unsave" : "Save"} ${deal.title}`}
          aria-pressed={saved}
        >
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="card-content">
        <div className="merchant-line">
          <span>{deal.merchant}</span>
          <span>
            {deal.region}
            {deal.inStore && " · In store"}
          </span>
        </div>
        <h3>
          <button onClick={() => open(deal)}>{deal.title}</button>
        </h3>
        <div className="card-price">
          <strong>{money(deal) ?? "See offer"}</strong>
          <span>
            {availability
              ? deal.price === null
                ? "Saved listing"
                : "Last listed price"
              : deal.discount
                ? "Listed discount"
                : "Source-listed offer"}
          </span>
        </div>
        {availability && (
          <p className="saved-status">
            {availability === "expired"
              ? "This offer has expired. Kept here for reference."
              : "Availability unknown. Check the original listing."}
          </p>
        )}
        <div className="card-bottom">
          <span suppressHydrationWarning>
            {deal.source} <span className="muted-dot">·</span>{" "}
            {elapsed(deal.publishedAt)}
          </span>
          <a
            href={deal.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${deal.title} on ${deal.source}`}
          >
            <ArrowUpRight size={20} />
          </a>
        </div>
      </div>
    </article>
  );
}

function DealDialog({
  deal,
  availability,
  close,
  saved,
  toggle,
}: {
  deal: Deal;
  availability: SavedAvailability;
  close: () => void;
  saved: boolean;
  toggle: (deal: Deal) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      const target =
        opener instanceof HTMLElement && opener.isConnected
          ? opener
          : document.getElementById("results-title");
      target?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="deal-dialog"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], [tabindex="0"]',
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-labelledby="deal-title"
    >
      <button
        className="dialog-close icon-button"
        aria-label="Close deal"
        onClick={close}
      >
        <X size={22} />
      </button>
      <ProductImage deal={deal} className="dialog-image" />
      <div className="dialog-content">
        <div className="eyebrow">
          {deal.merchant} <span> / </span> {deal.region} deal
          {deal.inStore && " · In store"}
        </div>
        <h2 id="deal-title">{deal.title}</h2>
        {availability && (
          <p className="feed-warning" role="status">
            {availability === "expired"
              ? "Expired offer. This saved listing is kept for reference; its price is no longer current."
              : "Not in the latest feed. This saved listing may have changed or expired; its price was last seen when listed."}
          </p>
        )}
        <div className="dialog-price">
          {money(deal) ?? "See offer at source"}
        </div>
        <p>
          {deal.description ||
            "Visit the original listing for full details and conditions."}
        </p>
        <div className="source-note">
          <Globe2 size={17} />
          <span>
            Found on {deal.source}. Prices and availability can change. Check
            shipping, membership and coupon conditions at the source.
          </span>
        </div>
        <a
          className="primary deal-link"
          href={deal.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {availability ? "Check original listing on" : "View deal on"}{" "}
          {deal.source}
          <ArrowUpRight size={18} />
        </a>
        <button
          className="secondary"
          aria-pressed={saved}
          onClick={() => toggle(deal)}
        >
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
          {saved ? "Remove from saved finds" : "Save for later"}
        </button>
      </div>
    </dialog>
  );
}

export default function DealsApp({
  initialFeed,
  initialBrowse,
  initialNow,
}: {
  initialFeed: Feed;
  initialBrowse: BrowseState;
  initialNow: number;
}) {
  const [feed, setFeed] = useState(initialFeed);
  const [query, setQuery] = useState(initialBrowse.query);
  const [category, setCategory] = useState<Category>(initialBrowse.category);
  const [region, setRegion] = useState<Region>(initialBrowse.region);
  const [sort, setSort] = useState<Sort>(initialBrowse.sort);
  const [savedDeals, setSavedDeals] = useState<Deal[]>([]);
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [savedOnly, setSavedOnly] = useState(initialBrowse.savedOnly);
  const [collection, setCollection] = useState<Collection>(
    initialBrowse.collection,
  );
  const [now, setNow] = useState(initialNow);
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  // History entries must still resolve after a stale listing is unsaved.
  const openedDeals = useRef(new Map<string, Deal>());
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const refreshPending = useRef(false);
  const [notice, setNotice] = useState("");
  const [browseLoaded, setBrowseLoaded] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const visitOnly = useRef(false);
  const resultsTitleRef = useRef<HTMLHeadingElement>(null);
  const previousView = useRef(savedOnly);

  useEffect(() => {
    if (previousView.current !== savedOnly) resultsTitleRef.current?.focus();
    previousView.current = savedOnly;
  }, [savedOnly]);

  useEffect(() => {
    const restore = () => {
      const state = readBrowseState(
        window.location.search,
        initialBrowse.collection,
      );
      setQuery(state.query);
      setCategory(state.category);
      setRegion(state.region);
      setSort(state.sort);
      setSavedOnly(state.savedOnly);
      setCollection(state.collection);
      setBrowseLoaded(true);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [initialBrowse.collection]);
  useEffect(() => {
    if (!browseLoaded) return;
    const search = writeBrowseState(window.location.search, {
      query,
      category,
      region,
      sort,
      savedOnly,
      collection,
    });
    const url = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;
    window.history.replaceState(window.history.state, "", url);
  }, [browseLoaded, query, category, region, sort, savedOnly, collection]);
  useEffect(() => {
    const restoreDialog = () => {
      const id = window.history.state?.bestdealsDeal;
      setActiveDeal(
        [...feed.deals, ...savedDeals].find((deal) => deal.id === id) ??
          openedDeals.current.get(id) ??
          null,
      );
    };
    restoreDialog();
    window.addEventListener("popstate", restoreDialog);
    return () => window.removeEventListener("popstate", restoreDialog);
  }, [feed.deals, savedDeals]);

  function openDeal(deal: Deal) {
    openedDeals.current.set(deal.id, deal);
    window.history.pushState(
      { ...window.history.state, bestdealsDeal: deal.id },
      "",
    );
    setActiveDeal(deal);
  }
  function closeDeal() {
    if (window.history.state?.bestdealsDeal) window.history.back();
    else setActiveDeal(null);
  }

  useEffect(() => {
    function syncSaved() {
      try {
        if (!visitOnly.current) setSavedDeals(readSavedDeals(localStorage));
      } catch {
        // Preserve visit-only saves when storage is unavailable or unreadable.
      }
      setSavedLoaded(true);
      setNow(Date.now());
    }
    function storageChanged(event: StorageEvent) {
      if (
        event.storageArea === localStorage &&
        (event.key === savedDealsKey ||
          event.key?.startsWith(savedDealPrefix) ||
          event.key === null)
      )
        syncSaved();
    }
    syncSaved();
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    window.addEventListener("storage", storageChanged);
    window.addEventListener("focus", syncSaved);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", storageChanged);
      window.removeEventListener("focus", syncSaved);
    };
  }, []);
  useEffect(() => {
    setPage(1);
  }, [query, category, region, sort, savedOnly, collection]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function toggle(deal: Deal) {
    const exists = savedDeals.some((d) => d.id === deal.id);
    try {
      if (visitOnly.current) throw new Error("Visit-only saves");
      setSavedDeals(updateSavedDeal(localStorage, deal, !exists));
      setNotice(
        exists
          ? "Removed from saved finds"
          : "Saved. A good find worth keeping.",
      );
    } catch {
      visitOnly.current = true;
      setSavedDeals((current) => {
        const others = current.filter((d) => d.id !== deal.id);
        return exists ? others : [...others, deal];
      });
      setNotice(
        exists
          ? "Removed for this visit. Browser storage is unavailable."
          : "Saved for this visit. Browser storage is unavailable.",
      );
    }
  }
  function navigateSaved(saved: boolean) {
    setSavedOnly(saved);
    const search = writeBrowseState(window.location.search, {
      query,
      category,
      region,
      sort,
      savedOnly: saved,
      collection,
    });
    window.history.pushState(
      window.history.state,
      "",
      `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`,
    );
  }
  async function refresh() {
    if (refreshPending.current) return;
    refreshPending.current = true;
    setRefreshing(true);
    setNotice("");
    try {
      const next = await refreshFeed();
      setFeed(next);
      setRefreshError("");
      if (!next.stale)
        setNotice("You’re all caught up. Feeds refresh every 15 minutes.");
    } catch (error) {
      setRefreshError(
        error instanceof Error && error.message.startsWith("The connection")
          ? error.message
          : "Couldn’t refresh. Check your connection and try again.",
      );
    } finally {
      refreshPending.current = false;
      setRefreshing(false);
    }
  }
  const allDeals = savedOnly
    ? savedDeals.map((d) => feed.deals.find((f) => f.id === d.id) ?? d)
    : feed.deals;
  const campaign = cyberMonday(now);
  const mondayDeals = cyberMondayDeals(feed.deals, now);
  const collectionDeals =
    !savedOnly && collection === "cyber-monday" ? mondayDeals : allDeals;
  const filtered = filterDeals(collectionDeals, query, category, region, sort);
  const savedPending = savedOnly && !savedLoaded;
  const pricedCount = filtered.filter((deal) => deal.price !== null).length;
  const hasSearchFilters = query.trim() !== "" || category !== "All finds";
  const sortHelp = savedPending
    ? ""
    : region === "all"
      ? "Choose one region to sort by price. Currencies are not converted."
      : !pricedCount
        ? "Price sorting is unavailable for these results: the sources have not provided sortable prices. Check each source for the current price."
        : sort === "price"
          ? `${pricedCount} of ${filtered.length} finds have sortable prices. Finds without a price appear last. Confirm current prices at the source.`
          : "";
  const featureDeals = campaign.active ? mondayDeals : feed.deals;
  const featured =
    featureDeals.find((d) => d.image && d.category === "Tech") ??
    featureDeals.find((d) => d.image);
  const savedIds = savedDeals.map((d) => d.id);
  const clear = () => {
    setQuery("");
    setCategory("All finds");
    setRegion("all");
    setSort("recent");
  };

  return (
    <>
      <a className="skip-link" href="#finds">
        Skip to deals
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="/" aria-label="bestdeals home">
            bestdeals<span className="brand-mark">✳</span>
          </a>
          <nav aria-label="Main navigation">
            <button
              className={!savedOnly ? "nav-active" : ""}
              aria-current={!savedOnly ? "page" : undefined}
              onClick={() => {
                navigateSaved(false);
                clear();
              }}
            >
              Discover
            </button>
            <button
              className={savedOnly ? "nav-active" : ""}
              aria-current={savedOnly ? "page" : undefined}
              onClick={() => {
                navigateSaved(true);
                clear();
              }}
            >
              <Bookmark size={16} />
              Saved finds{" "}
              {savedLoaded && (
                <span className="saved-count">{savedDeals.length}</span>
              )}
            </button>
          </nav>
          <div className="header-right">
            <span className="little-label">Less hunting. More finding.</span>
            <a className="header-cta" href="#finds">
              Find your next deal <ArrowDown size={15} />
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="live-dot" />
              {campaign.active
                ? `CYBER MONDAY · ${campaign.label.toUpperCase()}`
                : "THE INTERNET’S GOOD FINDS, TOGETHER"}
            </div>
            <h1
              id="hero-title"
              className={campaign.active ? "campaign-heading" : undefined}
            >
              {campaign.active ? "Cyber Monday." : "Good finds."}
              <br />
              <span>{campaign.active ? "Worth a look." : "Great prices."}</span>
              <svg
                viewBox="0 0 264 15"
                className="headline-underline"
                aria-hidden="true"
              >
                <path d="M3 10 Q130 -3 260 8 M70 13 Q160 5 246 13" />
              </svg>
            </h1>
            <p>
              {campaign.active
                ? "Cyber Monday offers from the latest deal feeds. Compare regions, check the terms, and save the finds worth keeping."
                : "Skip the endless tabs. Discover worthwhile deals from across the web, all in one happy place."}
            </p>
            <a
              className="hero-link"
              href="#finds"
              onClick={() => {
                if (campaign.active) {
                  navigateSaved(false);
                  setCollection("cyber-monday");
                  setQuery("");
                  setCategory("All finds");
                }
              }}
            >
              {campaign.active
                ? "Browse Cyber Monday"
                : "Meet your next good find"}{" "}
              <ArrowRight size={18} />
            </a>
            <div className="source-pills">
              <span>FOUND ACROSS</span>
              <b>Slickdeals</b>
              <b>HotUKDeals</b>
              <b>DealNews</b>
              <b>Schnäppchenfuchs</b>
              <b>DealDoktor</b>
            </div>
          </div>
          <div className="hero-art" aria-label="A find from the latest feed">
            <div className="art-grid" />
            <div className="orbit-label">
              <Sparkles size={15} /> Less scrolling, more saving
            </div>
            {featured ? (
              <button
                className="feature-card"
                onClick={() => openDeal(featured)}
              >
                <div className="feature-top">
                  <span>
                    {campaign.active
                      ? "THE CYBER MONDAY EDIT"
                      : "THE GOOD FIND EDIT"}
                  </span>
                  <ArrowUpRight size={18} />
                </div>
                <ProductImage deal={featured} />
                <div className="feature-info">
                  <span>{featured.merchant}</span>
                  <h2>{featured.title}</h2>
                  <strong>{money(featured) ?? "Explore this offer"}</strong>
                </div>
              </button>
            ) : (
              <div className="feature-card placeholder-feature">
                <Headphones size={110} />
                <h2>
                  Your next good find
                  <br />
                  is on its way.
                </h2>
              </div>
            )}
            <div className="round-stamp">
              <Tag size={21} />
              <span>
                GOOD DEAL.
                <br />
                GREAT FEELING.
              </span>
            </div>
            <span className="art-spark spark-one">✳</span>
            <span className="art-spark spark-two">✳</span>
          </div>
        </section>

        <section
          className="browse-section wrap"
          id="finds"
          aria-labelledby="results-title"
        >
          {!savedOnly && (campaign.active || collection === "cyber-monday") && (
            <div className="campaign-banner">
              <div>
                <strong>
                  <Tag size={17} aria-hidden="true" /> Cyber Monday ·{" "}
                  {campaign.label}
                </strong>
                <p>
                  {campaign.active
                    ? "Offers mentioning Cyber Monday in recent source listings. Prices and stock can change; check each offer’s terms."
                    : "Cyber Monday has wrapped up. Switch to all deals for the latest finds."}
                </p>
              </div>
              <div
                className="collection-switch"
                role="group"
                aria-label="Deal collection"
              >
                <button
                  aria-pressed={collection === "cyber-monday"}
                  onClick={() => setCollection("cyber-monday")}
                >
                  Cyber Monday <span>{mondayDeals.length}</span>
                </button>
                <button
                  aria-pressed={collection === "all"}
                  onClick={() => setCollection("all")}
                >
                  All deals
                </button>
              </div>
            </div>
          )}
          <div className="search-row">
            <div className="search-box">
              <Search size={21} />
              <input
                ref={searchRef}
                aria-label="Search deals"
                placeholder="A new pair of headphones? A better coffee maker?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  className="icon-button"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}
              <span className="search-hint">Find something good</span>
            </div>
            <div className="region-select">
              <Globe2 size={18} />
              <select
                aria-label="Deal region"
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value as Region);
                  if (e.target.value === "all" && sort === "price")
                    setSort("recent");
                }}
              >
                <option value="all">All regions</option>
                <option value="US">United States · $</option>
                <option value="UK">United Kingdom · £</option>
                <option value="DE">Germany · €</option>
              </select>
              <ChevronDown size={15} />
            </div>
          </div>
          <div className="categories" aria-label="Deal categories">
            {categories.map((item, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={item}
                  className={category === item ? "selected" : ""}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  <Icon size={17} />
                  {item}
                </button>
              );
            })}
          </div>

          <div className="results-toolbar">
            <div>
              <div className="section-kicker">
                {!savedOnly && collection === "cyber-monday"
                  ? "THE CYBER MONDAY COLLECTION"
                  : "A LITTLE DISCOVERY GOES A LONG WAY"}
              </div>
              <h2 id="results-title" ref={resultsTitleRef} tabIndex={-1}>
                {savedOnly
                  ? "Your saved finds"
                  : query.trim()
                    ? "Your search results"
                    : category !== "All finds"
                      ? `${category} finds`
                      : collection === "cyber-monday"
                        ? "Cyber Monday finds"
                        : "Fresh finds, worth a look."}
                {!savedPending && <span>{filtered.length}</span>}
              </h2>
            </div>
            <div className="toolbar-right">
              <button
                className="refresh-button"
                onClick={refresh}
                disabled={refreshing}
                aria-label="Refresh deals"
              >
                <RefreshCw size={15} className={refreshing ? "spinning" : ""} />
                <span>{refreshing ? "Refreshing" : "Refresh"}</span>
              </button>
              <label className="sort-select">
                <SlidersHorizontal size={15} />
                <select
                  aria-label="Sort deals"
                  aria-describedby={sortHelp ? "sort-help" : undefined}
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                >
                  <option value="recent">Newest first</option>
                  <option value="discount">Biggest % off</option>
                  {region !== "all" && (
                    <option value="price" disabled={!pricedCount}>
                      {pricedCount || savedPending
                        ? "Price: low to high"
                        : "Price: unavailable"}
                    </option>
                  )}
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
          </div>
          {refreshing ? (
            <p className="refresh-status" role="status">
              Refreshing feeds… You can keep browsing your current finds.
            </p>
          ) : refreshError ? (
            <div className="feed-warning refresh-status" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>
                {refreshError}{" "}
                {feed.deals.length
                  ? "Your current finds are still here."
                  : "No new listings could be loaded."}
              </span>
              <button className="secondary" onClick={refresh}>
                Try again
              </button>
            </div>
          ) : null}
          {sortHelp && (
            <p id="sort-help" className="saved-explainer" role="status">
              {sortHelp}
            </p>
          )}
          {feed.stale && !savedOnly && (
            <div className="feed-warning">
              {feed.unavailableSources.join(", ")}{" "}
              {feed.unavailableSources.length === 1 ? "is" : "are"} temporarily
              unavailable. Some listings may be from our last update.
            </div>
          )}
          {savedOnly && (
            <p className="saved-explainer">
              A little shortlist for later. Saved on this browser, no account
              needed. Listings stay saved even after leaving the latest feed.
            </p>
          )}
          <div aria-live="polite" className="sr-only">
            {savedPending ? "" : `${filtered.length} deals found`}
          </div>
          {savedPending ? (
            <p className="saved-explainer" role="status">
              Loading your saved finds…
            </p>
          ) : filtered.length ? (
            <div className="deals-grid">
              {filtered.slice(0, page * 16).map((deal) => (
                <DealCard
                  key={deal.id}
                  deal={deal}
                  availability={
                    savedOnly ? savedAvailability(deal, feed.deals, now) : null
                  }
                  saved={savedIds.includes(deal.id)}
                  toggle={toggle}
                  open={openDeal}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              {savedOnly ? <Bookmark size={34} /> : <Search size={34} />}
              <h3>
                {savedOnly && !savedDeals.length
                  ? "Keep the good ones close."
                  : "No finds here. Yet."}
              </h3>
              <p>
                {savedOnly && !savedDeals.length
                  ? "Tap the bookmark on any deal to start your little shortlist."
                  : !feed.deals.length && !savedOnly
                    ? "Our sources are taking a moment. Try refreshing in a little while."
                    : !savedOnly && collection === "cyber-monday"
                      ? "No current Cyber Monday offers match these filters. Try another region or explore all deals."
                      : "Try a different search or give those filters a little breathing room."}
              </p>
              <button
                className="primary"
                disabled={refreshing && !feed.deals.length && !savedOnly}
                onClick={() => {
                  if (!feed.deals.length && !savedOnly) void refresh();
                  else if (hasSearchFilters) {
                    setQuery("");
                    setCategory("All finds");
                    searchRef.current?.focus();
                  } else if (savedOnly) navigateSaved(false);
                  else if (collection === "cyber-monday") setCollection("all");
                  else void refresh();
                }}
              >
                {!feed.deals.length && !savedOnly
                  ? "Try refreshing"
                  : hasSearchFilters
                    ? "Clear search and category"
                    : savedOnly
                      ? "Explore all finds"
                      : collection === "cyber-monday"
                        ? "Explore all deals"
                        : "Try refreshing"}
                <ArrowRight size={17} />
              </button>
            </div>
          )}
          {filtered.length > page * 16 && (
            <div className="load-more">
              <button
                className="secondary"
                onClick={() => setPage((p) => p + 1)}
              >
                More good finds <ArrowDown size={16} />
              </button>
              <span>
                Showing {Math.min(page * 16, filtered.length)} of{" "}
                {filtered.length} finds
              </span>
            </div>
          )}
          <div className="feed-footer">
            <span>
              <span className="live-dot" />
              {refreshError
                ? "Last refresh failed · showing previous update"
                : feed.stale
                  ? "Latest available feeds"
                  : "Fresh from the source"}
            </span>
            <span>
              Checked{" "}
              <time dateTime={feed.updatedAt} suppressHydrationWarning>
                {new Date(feed.updatedAt).toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "UTC",
                })}{" "}
                UTC
              </time>{" "}
              · refreshes every 15 min
            </span>
          </div>
        </section>
        <section className="promise-band wrap">
          <div className="promise-icon">
            <Sparkles size={29} />
          </div>
          <div>
            <h2>Less noise. More “oh, nice.”</h2>
            <p>Real listings. Original sources. No made-up savings.</p>
          </div>
          <span className="promise-small">
            A small corner of a very big internet.
          </span>
        </section>
      </main>
      <footer className="site-footer wrap">
        <div className="footer-top">
          <a className="brand" href="/">
            bestdeals<span>✳</span>
          </a>
          <p>Good finds are better shared.</p>
          <a href="#finds">
            Back to the finds <ArrowUpRight size={15} />
          </a>
        </div>
        <div className="footer-bottom">
          <p>
            Curated feeds, not the whole internet. Offers link to the original
            listings; source sites may use affiliate links. Prices, shipping and
            availability can change.
          </p>
          <span>Made for the find.</span>
        </div>
      </footer>
      {activeDeal && (
        <DealDialog
          deal={feed.deals.find((d) => d.id === activeDeal.id) ?? activeDeal}
          availability={savedAvailability(
            feed.deals.find((d) => d.id === activeDeal.id) ?? activeDeal,
            feed.deals,
            now,
          )}
          saved={savedIds.includes(activeDeal.id)}
          toggle={toggle}
          close={closeDeal}
        />
      )}
      {notice && (
        <div className="toast" role="status">
          <Check size={17} />
          {notice}
        </div>
      )}
    </>
  );
}
