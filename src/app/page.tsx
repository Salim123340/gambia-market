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
          "id,title,price_gmd,images,created_at,category:categories(name),city:cities(name)",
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

    listings = (listingsResult.data ?? []).map(
      (listing) => ({
        id: listing.id,
        title: listing.title,
        price_gmd: Number(listing.price_gmd),
        images: listing.images ?? [],
        created_at: listing.created_at,
        category_name: getRelationName(listing.category) || "Uncategorized",
        city_name: getRelationName(listing.city) || "Unknown",
      }),
    );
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
