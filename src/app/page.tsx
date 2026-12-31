import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import MarketplaceHome, {
  type MarketplaceCategory,
  type MarketplaceCity,
  type MarketplaceListing,
} from "./components/MarketplaceHome";

function getRelationName(relation: unknown) {
  if (Array.isArray(relation)) {
    return relation[0]?.name ? String(relation[0].name) : "";
  }
  if (
    relation &&
    typeof relation === "object" &&
    "name" in relation &&
    relation.name
  ) {
    return String(relation.name);
  }
  return "";
}

function getRelation(relation: unknown): Record<string, unknown> | null {
  if (Array.isArray(relation)) {
    const first = relation[0];
    return first && typeof first === "object" ? (first as Record<string, unknown>) : null;
  }
  return relation && typeof relation === "object" ? (relation as Record<string, unknown>) : null;
}

async function HomeContent() {
  let listings: MarketplaceListing[] = [];
  let categories: MarketplaceCategory[] = [];
  let cities: MarketplaceCity[] = [];

  try {
    const supabase = await createClient();
    const [listingsResult, categoriesResult, citiesResult] = await Promise.all([
      supabase
        .from("listings")
        .select(
          "id,seller_id,title,price_gmd,images,created_at,category:categories(name),city:cities(name)",
        )
        .eq("status", "active")
        .eq("is_hidden", false)
        .order("created_at", { ascending: false }),
      supabase
        .from("categories")
        .select("id,name")
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("cities")
        .select("id,name")
        .eq("is_active", true)
        .order("name"),
    ]);

    if (listingsResult.error) {
      throw new Error(
        `Unable to load listings: ${listingsResult.error.message}`,
      );
    }
    if (categoriesResult.error) {
      throw new Error(
        `Unable to load categories: ${categoriesResult.error.message}`,
      );
    }
    if (citiesResult.error) {
      throw new Error(`Unable to load cities: ${citiesResult.error.message}`);
    }

    const rawListings = listingsResult.data ?? [];
    const sellerIds = Array.from(
      new Set(rawListings.map((l) => l.seller_id).filter(Boolean))
    );

    let profileMap = new Map<string, Record<string, unknown>>();
    if (sellerIds.length > 0) {
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, role, is_verified, created_at")
        .in("id", sellerIds);

      if (profilesData) {
        for (const profile of profilesData) {
          profileMap.set(profile.id, profile);
        }
      }
    }

    listings = rawListings.map((listing) => {
      const sellerRef = listing.seller_id ? profileMap.get(listing.seller_id) : null;
      return {
        id: listing.id,
        title: listing.title,
        price_gmd: Number(listing.price_gmd),
        images: listing.images ?? [],
        created_at: listing.created_at,
        category_name: getRelationName(listing.category) || "Uncategorized",
        city_name: getRelationName(listing.city) || "Unknown",
        seller_name:
          typeof sellerRef?.full_name === "string" && sellerRef.full_name.trim()
            ? sellerRef.full_name
            : "Gambia Market seller",
        seller_avatar_url:
          typeof sellerRef?.avatar_url === "string" ? sellerRef.avatar_url : null,
        seller_role:
          typeof sellerRef?.role === "string" ? sellerRef.role : "user",
        seller_is_verified: Boolean(sellerRef?.is_verified),
      };
    });
    categories = categoriesResult.data ?? [];
    cities = citiesResult.data ?? [];
  } catch (error) {
    console.error("Unable to load the marketplace homepage.", error);
  }

  return (
    <MarketplaceHome
      listings={listings}
      categories={categories}
      cities={cities}
    />
  );
}

export default function Home() {
  return (
    <Suspense fallback={<main className="page-loading">Loading listings…</main>}>
      <HomeContent />
    </Suspense>
  );
}

