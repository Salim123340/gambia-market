import { MetadataRoute } from "next";
import { createServerClient } from "@supabase/ssr";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : "https://gambiamarket.com");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  
  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/listings/new`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/commission`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // Dynamic listings from Supabase (using createServerClient without cookies for sitemap generation)
  let listingPages: MetadataRoute.Sitemap = [];
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return [];
          },
          setAll() {},
        },
      }
    );

    const { data: listings, error } = await supabase
      .from("listings")
      .select("id, updated_at, created_at")
      .eq("is_hidden", false)
      .order("created_at", { ascending: false });

    if (!error && listings) {
      listingPages = listings.map((listing) => ({
        url: `${siteUrl}/listings/${listing.id}`,
        lastModified: listing.updated_at ? new Date(listing.updated_at) : (listing.created_at ? new Date(listing.created_at) : now),
        changeFrequency: "daily" as const,
        priority: 0.9,
      }));
    }
  } catch (err) {
    console.error("Failed to fetch listings for sitemap:", err);
  }

  return [...staticPages, ...listingPages];
}
