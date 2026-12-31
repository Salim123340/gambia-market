"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { UserAvatar, AdminBadge } from "@/components/UserBadgesAndAvatar";

export type MarketplaceCategory = {
  id: string;
  name: string;
};

export type MarketplaceCity = {
  id: string;
  name: string;
};

export type MarketplaceListing = {
  id: string;
  title: string;
  price_gmd: number;
  images: string[];
  created_at: string;
  category_name: string;
  city_name: string;
  seller_name: string;
  seller_avatar_url: string | null;
  seller_role: string;
};

type MarketplaceHomeProps = {
  listings: MarketplaceListing[];
  categories: MarketplaceCategory[];
  cities: MarketplaceCity[];
};

function subscribeToMinute(callback: () => void) {
  const interval = setInterval(callback, 60_000);
  return () => clearInterval(interval);
}

function getMinuteSnapshot() {
  return Math.floor(Date.now() / 60_000);
}

function getServerMinuteSnapshot() {
  return 0;
}

function formatRelativeTime(dateString: string, currentMinute: number) {
  const timestamp = new Date(dateString).getTime();
  const elapsedSeconds = Math.floor(
    (currentMinute * 60_000 - timestamp) / 1000,
  );

  if (elapsedSeconds < 60) return "Just now";
  if (elapsedSeconds < 3600) {
    const minutes = Math.floor(elapsedSeconds / 60);
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }
  if (elapsedSeconds < 86400) {
    const hours = Math.floor(elapsedSeconds / 3600);
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(elapsedSeconds / 86400);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function isVideoUrl(url: string): boolean {
  const extension = url.split(".").pop()?.toLowerCase().split("?")[0];
  return ["mp4", "mov", "webm", "quicktime"].includes(extension || "");
}

function formatPrice(price: number) {
  return `GMD ${price.toLocaleString("en-GM", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function MarketplaceHome({
  listings,
  categories,
  cities,
}: MarketplaceHomeProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [sort, setSort] = useState("newest");
  const currentMinute = useSyncExternalStore(
    subscribeToMinute,
    getMinuteSnapshot,
    getServerMinuteSnapshot,
  );

  const visibleListings = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const filtered = listings.filter((listing) => {
      const matchesKeyword =
        !keyword ||
        listing.title.toLowerCase().includes(keyword) ||
        listing.category_name.toLowerCase().includes(keyword) ||
        listing.city_name.toLowerCase().includes(keyword);
      const matchesCategory =
        !category || listing.category_name === category;
      const matchesCity = !city || listing.city_name === city;

      return matchesKeyword && matchesCategory && matchesCity;
    });

    return [...filtered].sort((first, second) => {
      if (sort === "price-asc") return first.price_gmd - second.price_gmd;
      if (sort === "price-desc") return second.price_gmd - first.price_gmd;
      return (
        new Date(second.created_at).getTime() -
        new Date(first.created_at).getTime()
      );
    });
  }, [category, city, listings, search, sort]);

  return (
    <main className="marketplace-page">
      <section className="hero">
        <p className="eyebrow">Buy and sell across The Gambia</p>
        <h1>Find what you need, close to home.</h1>
        <p className="hero-copy">
          Browse local listings in cities and categories across the country.
        </p>
      </section>

      <section className="filters" aria-label="Listing filters">
        <label className="search-field">
          <span>Search listings</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Try “phone”, “car”, or “furniture”"
          />
        </label>

        <label>
          <span>Category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>City</span>
          <select
            value={city}
            onChange={(event) => setCity(event.target.value)}
          >
            <option value="">All cities</option>
            {cities.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </label>
      </section>

      <div className="city-pills-container" style={{ width: "min(1180px, calc(100% - 40px))", margin: "16px auto 0", display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "6px" }}>
        <button
          type="button"
          onClick={() => setCity("")}
          className={`city-pill ${city === "" ? "active" : ""}`}
          style={{
            padding: "8px 16px",
            borderRadius: "999px",
            border: "1px solid",
            borderColor: city === "" ? "var(--green)" : "var(--line)",
            background: city === "" ? "var(--green)" : "#ffffff",
            color: city === "" ? "#ffffff" : "var(--ink)",
            fontSize: "0.85rem",
            fontWeight: "700",
            whiteSpace: "nowrap",
            cursor: "pointer",
            transition: "all 0.15s ease",
          }}
        >
          All Gambia
        </button>
        {["Serekunda", "Banjul", "Brikama", "Bakau", "Brusubi", "Sukuta"].map((cityName) => {
          const isActive = city === cityName;
          return (
            <button
              key={cityName}
              type="button"
              onClick={() => setCity(cityName)}
              className={`city-pill ${isActive ? "active" : ""}`}
              style={{
                padding: "8px 16px",
                borderRadius: "999px",
                border: "1px solid",
                borderColor: isActive ? "var(--green)" : "var(--line)",
                background: isActive ? "var(--green)" : "#ffffff",
                color: isActive ? "#ffffff" : "var(--ink)",
                fontSize: "0.85rem",
                fontWeight: "700",
                whiteSpace: "nowrap",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {cityName}
            </button>
          );
        })}
      </div>

      <section className="listings-section">
        <div className="section-heading">
          <h2>Active listings</h2>
          <p>
            {visibleListings.length} listing
            {visibleListings.length === 1 ? "" : "s"}
          </p>
        </div>

        {visibleListings.length ? (
          <div className="listing-grid">
            {visibleListings.map((listing) => (
              <Link
                className="listing-card"
                href={`/listings/${listing.id}`}
                key={listing.id}
              >
                <div className="listing-image">
                  {listing.images[0] ? (
                    isVideoUrl(listing.images[0]) ? (
                      <video
                        src={`${listing.images[0]}#t=0.5`}
                        preload="metadata"
                        muted
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Image
                        src={listing.images[0]}
                        alt={listing.title}
                        fill
                        sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 25vw"
                      />
                    )
                  ) : (
                    <span>No image</span>
                  )}
                </div>
                <div className="listing-body">
                  <p className="listing-price">{formatPrice(listing.price_gmd)}</p>
                  <h3>{listing.title}</h3>
                  <p className="listing-meta">
                    {listing.city_name} · {listing.category_name}
                  </p>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "6px 0", flexWrap: "wrap" }}>
                    <UserAvatar
                      avatarUrl={listing.seller_avatar_url}
                      fullName={listing.seller_name}
                      size={24}
                    />
                    <span style={{ fontSize: "0.8rem", fontWeight: "700", color: "var(--foreground)" }}>
                      {listing.seller_name}
                    </span>
                    {listing.seller_role === "admin" && <AdminBadge size="sm" />}
                  </div>
                  <time dateTime={listing.created_at}>
                    {formatRelativeTime(listing.created_at, currentMinute)}
                  </time>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No listings found</h3>
            <p>Try a different keyword or clear one of your filters.</p>
          </div>
        )}
      </section>
    </main>
  );
}
