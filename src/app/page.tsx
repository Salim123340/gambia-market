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
    listings = await Promise.all(
      rawListings.map(async (listing) => {
        let sellerProfile: { full_name?: string | null; avatar_url?: string | null; role?: string | null } | null = null;
        if (listing.seller_id) {
          try {
            const { data } = await supabase
              .from("profiles")
              .select("full_name, avatar_url, role")
              .eq("id", listing.seller_id)
              .maybeSingle();
            sellerProfile = data;
          } catch {
            sellerProfile = null;
          }
        }
        let sellerRole = sellerProfile?.role || "user";
        if (sellerRole !== "admin" && listing.seller_id) {
          try {
            const { data: roleData } = await supabase
              .from("user_roles")
              .select("role")
              .eq("user_id", listing.seller_id)
              .maybeSingle();
            if (roleData?.role === "admin") {
              sellerRole = "admin";
            }
          } catch {
            // safe fallback
          }
        }
        return {
          id: listing.id,
          title: listing.title,
          price_gmd: Number(listing.price_gmd),
          images: listing.images ?? [],
          created_at: listing.created_at,
          category_name: getRelationName(listing.category) || "Uncategorized",
          city_name: getRelationName(listing.city) || "Unknown",
          seller_name: sellerProfile?.full_name || "Gambia Market seller",
          seller_avatar_url: sellerProfile?.avatar_url || null,
          seller_role: sellerRole,
        };
      })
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

